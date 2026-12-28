import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import evidence from "../../evidence/v3/agent-session-cache-reuse/layout-linter-output.json";
import { AUTHOR_PROFILE } from "../../lib/author-profile";

const checkoutPath = ".evidence-tools/audit-prompt-caching-v0.1.3";
const origin = "https://github.com/sernote/audit-prompt-caching.git";
const tag = "v0.1.3";
const head = "cbf216e73b0b49064e44e7a9ed1a174d1c5dbd23";

function readRequiredFile(path: string): string {
  expect(existsSync(path), `Missing required file: ${path}`).toBe(true);
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

describe("agent-session cache-reuse evidence recipe", () => {
  it("preserves the historical commands used to capture both runs", () => {
    expect(evidence.runs.map((run) => run.command)).toEqual([
      "python3 /private/tmp/notevskii-v3-audit-v0.1.3/audit-prompt-caching/scripts/layout_linter.py evidence/v3/agent-session-cache-reuse/step-stable.json",
      "python3 /private/tmp/notevskii-v3-audit-v0.1.3/audit-prompt-caching/scripts/layout_linter.py evidence/v3/agent-session-cache-reuse/step-drift.json"
    ]);
  });

  it("provides a fail-closed portable clone and exact origin, tag, and HEAD checks", () => {
    expect(evidence).toMatchObject({
      portableVerificationRecipe: {
        checkoutPath,
        origin,
        tag,
        head,
        freshCloneCommand: `test ! -e ${checkoutPath} && git clone --depth 1 --branch ${tag} ${origin} ${checkoutPath}`,
        originCheckCommand: `git -C ${checkoutPath} remote get-url origin | grep -Fx '${origin}'`,
        exactTagCheckCommand: `git -C ${checkoutPath} describe --tags --exact-match HEAD | grep -Fx '${tag}'`,
        headCheckCommand: `git -C ${checkoutPath} rev-parse HEAD | grep -Fx '${head}'`
      }
    });
  });
});

describe("v3.1 public content evidence", () => {
  it("defines the frozen source-backed author profile contract", () => {
    expect(AUTHOR_PROFILE.id).toBe("https://notevskii.tech/about/#person");
    expect(AUTHOR_PROFILE.name).toBe("Сергей Нотевский");
    expect(AUTHOR_PROFILE.role).toBe("AI Platform Lead");
    expect(AUTHOR_PROFILE.company).toBe("Битрикс24");
    expect(AUTHOR_PROFILE.url).toBe("https://notevskii.tech/about/");
    expect(AUTHOR_PROFILE.sameAs).toEqual([
      "https://habr.com/ru/users/Ser_no/",
      "https://github.com/sernote",
      "https://t.me/sergeinotevskii"
    ]);
    expect(AUTHOR_PROFILE.aboutIntro).toBe(
      "Я руковожу направлением AI Platform в Битрикс24. Мы строим и поддерживаем платформу, через которую продукты компании работают с моделями."
    );
    expect(AUTHOR_PROFILE.currentWork).toBe(
      "Отвечаю за команду и технические решения. Вместе мы решаем, как распределить запросы между моделями, сколько мощностей оставить на пик и как заметить, что после обновления ответы стали хуже."
    );
    expect(AUTHOR_PROFILE.career).toBe(
      "До перехода в продуктовую роль я уже несколько лет работал на технической стороне продукта. После выхода ChatGPT начал разрабатывать и внедрять AI-сценарии. В 2024 году к этой работе добавились продуктовая роль и AI-евангелизм в Битрикс24. В 2025-м я перешёл в разработку CoPilot, а сейчас руковожу AI Platform."
    );
    expect(AUTHOR_PROFILE.sitePurpose).toEqual([
      "Меня интересует путь запроса от кнопки в продукте до готового ответа. В блоге я разбираю отдельные решения. В справочнике AI Platform показываю, как они связаны.",
      "Три открытых проекта помогают проверять гипотезы руками. В drylay можно изменить нагрузку и посмотреть, как растёт очередь. audit-prompt-caching показывает, в каком месте расходятся два промпта. А отдельный хэндбук на kvhandbook.tech/ru собирает в одну систему всё про KV- и префикс-кэш — от памяти GPU до экономики агентов."
    ]);
    expect(AUTHOR_PROFILE.channelName).toBe("AI да парень!");

    const aboutCopy = [
      AUTHOR_PROFILE.aboutIntro,
      AUTHOR_PROFILE.currentWork,
      AUTHOR_PROFILE.career,
      ...AUTHOR_PROFILE.sitePurpose,
      AUTHOR_PROFILE.channelPitch,
      AUTHOR_PROFILE.organizerNote
    ];

    // The "не просто X, а Y" / "не только X, но и Y" negative parallelism is the single most
    // detectable LLM tell in Russian copy. Keep it out of the About page.
    for (const line of aboutCopy) {
      expect(line.trim().length).toBeGreaterThan(0);
      expect(line).not.toMatch(/не\s+просто\s+[^,.]+,\s*а\s/i);
      expect(line).not.toMatch(/не\s+только\s+[^,.]+,\s*но\s+и\s/i);
      expect(line).not.toMatch(/\b(?:является|данн(?:ый|ая|ое|ые))\b/i);
      expect(line).not.toMatch(/стоит\s+отметить|важно\s+понимать|таким\s+образом/i);
    }

    // AGENTS.md forbids publishing Bitrix24 internal scale, topology and cost. The About copy
    // must stay free of request volumes, fleet or headcount claims.
    const allCopy = JSON.stringify(AUTHOR_PROFILE);
    for (const forbidden of [
      "внешних API",
      "внешним моделям",
      "За что отвечаю",
      "На чём я стою",
      "выбираю, адаптирую",
      "Исключений нет"
    ]) {
      expect(allCopy).not.toContain(forbidden);
    }

    for (const forbidden of [
      /\d[\d\s.,]*\s*млн/i,
      /\d+\s*(?:млн|млрд|K|тыс)\+/i,
      /\d+\+\s*GPU/i,
      /GPU\s*(?:в\s*парке|-\s*нод)/i,
      /\d+\s*инженер/i,
      /\d+\s*(?:FTE|команд)/i,
      /запросов\s*(?:в|за)\s*(?:месяц|сутки|день)/i
    ]) {
      expect(allCopy).not.toMatch(forbidden);
    }

    expect(Object.isFrozen(AUTHOR_PROFILE)).toBe(true);
    expect(Object.isFrozen(AUTHOR_PROFILE.sameAs)).toBe(true);
    expect(Object.isFrozen(AUTHOR_PROFILE.sitePurpose)).toBe(true);
  });

  it("keeps the compact workload note identity, publication date and reading connections", () => {
    const noteText = readRequiredFile(
      join(process.cwd(), "content/v3/blog/workload-shape-over-model-name.mdx")
    );

    expect(noteText).toContain("entityId: workload-shape-over-model-name");
    expect(noteText).toContain("editorialFormat: note");
    expect(noteText).toContain('publishedAt: "2026-08-02"');
    expect(noteText).toContain('updatedAt: "2026-09-05"');
    expect(noteText).toContain("(/blog/hybrid-reasoners-in-production/)");
    expect(noteText).toContain("(/ai-platform/areas/inference-plane/)");
    expect(noteText.match(/^## /gm)).toBeNull();
  });

  it("keeps the six verified external publication records", () => {
    const publicationDir = join(process.cwd(), "content/v3/publications");
    const expectedFiles = [
      ["prefix-cache-the-code.mdx", "2026-08-02"],
      ["prefix-cache-habr.mdx", "2026-08-02"],
      ["effective-cost-habr.mdx", "2026-08-02"],
      ["agent-skills-habr.mdx", "2026-08-02"],
      ["context-window-habr.mdx", "2026-08-14"],
      ["prompt-engineering-vc.mdx", "2026-08-02"]
    ] as const;

    for (const [fileName, updatedAt] of expectedFiles) {
      const text = readRequiredFile(join(publicationDir, fileName));
      expect(text).toContain("kind: external-note");
      expect(text).toContain("slug: null");
      expect(text).toContain("editorialFormat: null");
      expect(text).toContain("publicationStatus: published");
      expect(text).toContain(`updatedAt: "${updatedAt}"`);
      expect(text).toContain("supersedes: null");
      expect(text).toContain("supersededBy: null");
    }

    expect(
      existsSync(join(process.cwd(), "content/v3/blog/short-prompt-not-cheap.mdx"))
    ).toBe(false);
  });

  it("moves the synthetic case relation from the deleted note to its verified replacement", () => {
    const caseText = readRequiredFile(
      join(
        process.cwd(),
        "content/v3/ai-platform/cases/agent-session-cache-reuse.mdx"
      )
    );

    expect(caseText).toContain("    - prefix-cache-habr");
    expect(caseText).toContain(
      "[«Короткий промпт ≠ дешёвый промпт: как оптимизация ломает prefix cache в LLM-агентах»](https://habr.com/ru/companies/bitrix/articles/1033822/)"
    );
    expect(caseText).not.toContain("short-prompt-not-cheap");
  });

  it("keeps published external notes from pointing to draft-only platform areas", () => {
    for (const fileName of ["agent-skills-habr.mdx", "prompt-engineering-vc.mdx"]) {
      const text = readRequiredFile(
        join(process.cwd(), "content/v3/publications", fileName)
      );

      expect(text).toContain("relations: {}");
      expect(text).not.toContain("context-agent-runtime");
    }
  });
});
