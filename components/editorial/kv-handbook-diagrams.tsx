import styles from "./podcast-diagrams.module.css";

export function FiveCachePlanesDiagram() {
  const planes = [
    [
      "01",
      "engine_kv · KV-блоки внимания в HBM GPU",
      "vLLM APC, SGLang Radix, TensorRT-LLM · Поломка: дрейф префикса, потери на границах блоков, вытеснение по LRU.",
      "Метрика: prefix hit ratio, prefill TTFT"
    ],
    [
      "02",
      "external_kv · Выгруженные или общие KV-тензоры",
      "OffloadingConnector, Mooncake, LMCache, MFlashKV · Поломка: несовпадение cross-process хэшей (AP-14), узкий PCIe/NIC.",
      "Метрика: перенос против пересчёта, мс"
    ],
    [
      "03",
      "provider_prompt · Управляемый префикс-кэш API",
      "OpenAI, Anthropic, Gemini, Bedrock, DeepSeek · Поломка: убыточная платная запись, fallback прокси, ошибки в знаменателе usage.",
      "Метрика: cached_tokens, cache_read_input_tokens"
    ],
    [
      "04",
      "gateway_response · Точный готовый ответ на шлюзе",
      "LiteLLM, Cloudflare AI Gateway, Mastra · Поломка: выдают за prefix hit; устаревшие ответы при скользящем TTL.",
      "Метрика: response hit rate"
    ],
    [
      "05",
      "semantic_response · Похожий ответ по эмбеддингам",
      "Векторный кэш, семантические роутеры · Поломка: ложные совпадения смысла, лишняя задержка поиска.",
      "Метрика: hit rate по порогу сходства"
    ]
  ];

  return (
    <figure className={`${styles.figure} not-prose`} aria-labelledby="five-cache-planes-caption">
      <figcaption id="five-cache-planes-caption" className={styles.caption}>
        Пять плоскостей кэширования в LLM-стеке
      </figcaption>
      <p className={styles.lead}>
        Использовать несколько слоёв сразу нормально. Ошибка начинается там, где их складывают в одну метрику.
      </p>
      <ol className={styles.stages}>
        {planes.map(([number, title, detail, metric]) => (
          <li key={number} className={styles.stage}>
            <span className={styles.number} aria-hidden="true">{number}</span>
            <div>
              <strong>{title}</strong>
              <p>{detail}</p>
              <span className={styles.evidence}>{metric}</span>
            </div>
          </li>
        ))}
      </ol>
      <p className={styles.footer}>
        Семантический роутер и кэш ответов на шлюзе не заменяют KV-кэш и не ускоряют холодный prefill.
      </p>
    </figure>
  );
}

export function KvAuditSplitDiagram() {
  return (
    <figure className={`${styles.figure} not-prose`} aria-labelledby="kv-audit-split-caption">
      <figcaption id="kv-audit-split-caption" className={styles.caption}>
        Красивый hit rate против реального эффекта
      </figcaption>
      <div className={styles.comparison}>
        <div className={styles.unbounded}>
          <p className={styles.label}>Дашборд про hit rate</p>
          <p className={styles.loop}>
            90% на входе <span aria-hidden="true">→</span> Спокойный отчёт <span aria-hidden="true">→</span> Покупка новых GPU
          </p>
          <p>
            Счёт почти не падает из-за длинного output, платная запись 2× уходит в минус при одном чтении, а холодный 32K prefill фризит стрим соседям.
          </p>
          <div className={styles.return}>↻ Рост hit rate с 70% до 95% не отвечает, стало ли дешевле или быстрее</div>
        </div>
        <div className={styles.bounded}>
          <p className={styles.label}>Инженерная проверка</p>
          <p className={styles.loop}>
            Экономика <span aria-hidden="true">+</span> Железо <span aria-hidden="true">+</span> CI-гейт
          </p>
          <ul className={styles.outcomes}>
            <li>
              <span>Счёт и платная запись</span>
              <strong>Считать долю output и порог окупаемости N_min до настройки TTL</strong>
            </li>
            <li>
              <span>Граница блока на гибридах</span>
              <strong>Проверять block_size (например, 832 токена на Qwen3.8-27B)</strong>
            </li>
            <li>
              <span>Влияние на соседей</span>
              <strong>Смотреть ITL p99 фонового стрима рядом с собственным TTFT</strong>
            </li>
            <li>
              <span>Защита от дрейфа</span>
              <strong>Гонять prefix_stability_check.py в CI на паре отрендеренных запросов</strong>
            </li>
          </ul>
        </div>
      </div>
      <p className={styles.footer}>
        Главный вопрос на ревью: что именно изменилось в деньгах и задержках.
      </p>
    </figure>
  );
}
