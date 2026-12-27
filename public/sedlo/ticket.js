const byId = id => document.getElementById(id);
const form = byId("gate");
const code = byId("code");
const peek = byId("peek");
const enter = byId("enter");
const notice = byId("notice");
const meter = byId("meter");
const story = byId("story");
const encoder = new TextEncoder();
const aes = { name: "AES-GCM", length: 256 };
const invite = encoder.encode("sedlo.invite.v1");
const act = encoder.encode("sedlo.game.v1");

byId("about").onclick = () => story.showModal();
byId("dismiss").onclick = byId("back").onclick = () => story.close();
story.addEventListener("click", event => {
  if (event.target === story) story.close();
});

function reveal(show) {
  code.type = show ? "text" : "password";
  peek.setAttribute("aria-pressed", String(show));
  peek.title = show ? "Скрыть промокод" : "Показать промокод";
  peek.setAttribute("aria-label", peek.title);
}

peek.onclick = () => reveal(code.type === "password");
code.oninput = () => {
  form.classList.remove("error");
  code.removeAttribute("aria-invalid");
  notice.textContent = code.value ? "" : "Можно вставить приглашение целиком.";
};

// Only inspect text explicitly pasted by the player. The rest of an
// invitation (including any link) never becomes part of the form.
function clean(value) {
  return value.toUpperCase().replace(/[\u2010-\u2015\u2212]/gu, "-")
    .replace(/[\u200B-\u200D\uFEFF]/gu, "");
}

code.addEventListener("paste", event => {
  if (!event.clipboardData || code.readOnly || code.disabled) return;
  const raw = clean(event.clipboardData.getData("text/plain"));
  const invitations = [...raw.matchAll(/(?:^|[^A-Z0-9])([A-HJ-NP-Z2-9]{5}(?:-[A-HJ-NP-Z2-9]{5}){3})(?![A-Z0-9])/g)];
  if (!invitations.length) return;
  event.preventDefault();
  reveal(false);
  if (invitations.length > 1) {
    code.value = "";
    warn("Вставь одно приглашение за раз.", true);
    return;
  }
  code.value = invitations[0][1];
  code.dispatchEvent(new Event("input", { bubbles: true }));
});

function lockControls(busy) {
  enter.disabled = peek.disabled = code.readOnly = busy;
  form.setAttribute("aria-busy", String(busy));
  byId("caption").textContent = busy ? "Проверяем код…" : "Играть";
  if (!busy) meter.hidden = true;
}

function warn(text, invalid = false) {
  lockControls(false);
  form.classList.add("error");
  notice.textContent = text;
  if (invalid) {
    code.setAttribute("aria-invalid", "true");
    code.focus();
    code.select();
  }
}

function unpack(base64, length) {
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  if (bytes.length !== length) throw new Error("Invalid envelope");
  return bytes;
}

// A code opens a short, authenticated key envelope. Only then do we
// request the large encrypted game. Neither request includes the code.
async function openPass(value, pack) {
  if (pack.v !== 1 || !/^act-[0-9a-f]{16}\.dat$/.test(pack.file) ||
      !Number.isSafeInteger(pack.bytes) || pack.bytes < 1 || pack.bytes > 64000000 ||
      !Array.isArray(pack.passes) || !pack.passes.length || pack.passes.length > 200) {
    throw new Error("Invalid edition");
  }
  const input = await crypto.subtle.importKey("raw", encoder.encode(value), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: unpack(pack.salt, 16), iterations: 600000, hash: "SHA-256" },
    input, aes, false, ["decrypt"]
  );
  for (const entry of pack.passes) {
    const iv = unpack(entry.iv, 12);
    const box = unpack(entry.box, 48);
    let raw;
    try {
      raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: invite }, key, box);
    } catch (error) {
      if (error.name === "OperationError") continue;
      throw error;
    }
    try {
      return await crypto.subtle.importKey("raw", raw, aes, false, ["decrypt"]);
    } finally {
      new Uint8Array(raw).fill(0);
    }
  }
  return null;
}

async function readEdition(name, read) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch("./" + name, {
      credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
      signal: controller.signal, cache: name === "passes.json" ? "no-cache" : "default"
    });
    if (!response.ok) throw new Error("Edition unavailable");
    return await read(response);
  } finally {
    clearTimeout(timer);
  }
}

function progress(amount) {
  meter.hidden = false;
  meter.firstElementChild.style.transform = "scaleX(" + amount + ")";
  byId("caption").textContent = "Загрузка · " + Math.floor(amount * 100) + "%";
}

async function download(response, size) {
  const reader = response.body.getReader();
  const content = new Uint8Array(size);
  let position = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value.length > size - position) {
      await reader.cancel();
      throw new Error("Unexpected length");
    }
    content.set(value, position);
    position += value.length;
    progress(position / size);
  }
  if (position !== size) throw new Error("Incomplete edition");
  return content;
}

async function readGame(key, pack) {
  progress(0);
  const sealed = await readEdition(pack.file, res => download(res, pack.bytes));
  byId("caption").textContent = "Открываем ворота…";
  const gzip = await crypto.subtle.decrypt({
    name: "AES-GCM", iv: unpack(pack.iv, 12), additionalData: act
  }, key, sealed);
  const stream = new Blob([gzip]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream, { headers: { "Content-Type": "text/html;charset=utf-8" } }).blob();
}

async function showGame(file) {
  const frame = document.createElement("iframe");
  frame.id = "world-frame";
  frame.title = "Седло всплыло. Дальний Восторг";
  frame.allow = "gamepad";
  frame.allowFullscreen = true;
  const url = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Game timeout")), 30000);
      frame.onload = () => {
        clearTimeout(timer);
        // boot() moves the logo into the loading screen before it starts
        // WebGL. The static canvas alone cannot confirm script execution.
        const doc = frame.contentDocument;
        if (doc?.querySelector("#loadWord .wordmark, #menu:not([hidden]), #reload:not([hidden])")) resolve();
        else reject(new Error("Game unavailable"));
      };
      frame.src = url;
      document.body.append(frame);
    });
    frame.onload = null;
    // The temporary URL is released below. On a WebGL startup failure,
    // restart through the entry page instead of reloading an expired URL.
    const retry = frame.contentDocument.getElementById("reload");
    if (retry) retry.onclick = () => window.location.reload();
    code.value = "";
    if (story.open) story.close();
    byId("lobby").remove();
    story.remove();
    document.body.classList.add("playing");
    frame.classList.add("live");
    frame.contentWindow.focus();
  } catch (error) {
    frame.onload = null;
    frame.remove();
    throw error;
  } finally {
    URL.revokeObjectURL(url);
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (enter.disabled) return;
  const value = clean(code.value).replace(/[\s-]/gu, "");
  if (!value) return warn("Введи промокод из приглашения.", true);
  if (!/^[A-HJ-NP-Z2-9]{20}$/.test(value)) {
    return warn("Проверь код. В нём 20 латинских букв и цифр.", true);
  }

  notice.textContent = "";
  form.classList.remove("error");
  code.removeAttribute("aria-invalid");
  reveal(false);
  lockControls(true);
  try {
    const pack = await readEdition("passes.json", res => res.json());
    const key = await openPass(value, pack);
    if (!key) return warn("Промокод не подошёл. Проверь его и попробуй ещё раз.", true);
    const file = await readGame(key, pack);
    await showGame(file);
  } catch {
    warn("Не удалось загрузить игру. Проверь соединение и повтори вход.");
  }
});

if (window.top !== window.self || !window.isSecureContext || !window.crypto?.subtle ||
    !window.DecompressionStream) {
  code.disabled = peek.disabled = true;
  notice.textContent = "Открой эту страницу в новой вкладке современного браузера по HTTPS.";
} else {
  enter.disabled = false;
}
window.addEventListener("pagehide", () => {
  code.value = "";
  reveal(false);
});
