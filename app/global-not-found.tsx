export default function GlobalNotFound() {
  return (
    <html lang="ru">
      <head><title>Страница не найдена — Сергей Нотевский</title></head>
      <body style={{ margin: 0, background: "#0b0d10", color: "#e8ecf0", fontFamily: "system-ui, sans-serif" }}>
        <main id="main-content" style={{ maxWidth: 800, margin: "18vh auto", padding: "0 6vw" }}>
          <p style={{ color: "#86b6ff" }}>404 · Сергей Нотевский</p>
          <h1 style={{ fontSize: "clamp(2rem, 7vw, 5rem)" }}>Страница не найдена</h1>
          <nav aria-label="Разделы сайта" style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
            {Object.entries({ "/": "Главная", "/blog/": "Блог", "/materials/": "Материалы", "/ai-platform/": "AI Platform" }).map(([url, label]) => (
              <a key={url} href={url} style={{ color: "#86b6ff" }}>{label}</a>
            ))}
          </nav>
        </main>
      </body>
    </html>
  );
}
