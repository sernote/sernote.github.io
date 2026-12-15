import styles from "./podcast-diagrams.module.css";

export function ModelReleaseDiagram() {
  const stages = [
    ["01", "Модель запустилась", "Загрузились веса. Пришёл ответ.", "Проверили запуск"],
    ["02", "Сценарий работает", "Качество, формат ответа и инструменты проходят проверку на ваших задачах.", "Проверили результат"],
    ["03", "Сервис держит нагрузку", "Известны задержки и пределы нагрузки. Есть наблюдение и путь отката.", "Проверили эксплуатацию"]
  ];
  return (
    <figure className={`${styles.figure} not-prose`} aria-labelledby="model-release-caption">
      <figcaption id="model-release-caption" className={styles.caption}>От первого ответа до рабочего сервиса</figcaption>
      <p className={styles.lead}>Каждый переход требует новой проверки.</p>
      <ol className={styles.stages}>
        {stages.map(([number, title, detail, evidence]) => (
          <li key={number} className={styles.stage}>
            <span className={styles.number} aria-hidden="true">{number}</span>
            <div><strong>{title}</strong><p>{detail}</p><span className={styles.evidence}>{evidence}</span></div>
          </li>
        ))}
      </ol>
      <p className={styles.footer}>Поддержка в движке открывает путь к проверке. Она не заменяет её.</p>
    </figure>
  );
}

export function AgentStopDiagram() {
  return (
    <figure className={`${styles.figure} not-prose`} aria-labelledby="agent-stop-caption">
      <figcaption id="agent-stop-caption" className={styles.caption}>Что останавливает агента</figcaption>
      <div className={styles.comparison}>
        <div className={styles.unbounded}>
          <p className={styles.label}>«Сделай идеально»</p>
          <p className={styles.loop}>Правка <span aria-hidden="true">→</span> Ревью <span aria-hidden="true">→</span> Правка</p>
          <p>Новый возможный недостаток становится новой задачей.</p>
          <div className={styles.return}>↻ Критерий завершения меняется по ходу работы</div>
        </div>
        <div className={styles.bounded}>
          <p className={styles.label}>Проверяемая задача</p>
          <p className={styles.loop}>Гипотеза <span aria-hidden="true">→</span> Проверка</p>
          <p>Сравнить результат с заранее заданным критерием.</p>
          <ul className={styles.outcomes}>
            <li><span>Критерий выполнен</span><strong>Завершить</strong></li>
            <li><span>Нет, бюджет остался</span><strong>Следующая гипотеза</strong></li>
            <li><span>Лимит или блокер</span><strong>Вернуться к человеку</strong></li>
          </ul>
        </div>
      </div>
      <p className={styles.footer}>Критерий, границы изменений и бюджет задают до запуска цикла.</p>
    </figure>
  );
}

export function ExcessivenessCycleDiagram() {
  const waves = [
    [
      "01",
      "Токены («токенмаксинг»)",
      "Циклы, рои агентов и облачные упряжки сжигают миллиарды токенов под субсидированной подпиской.",
      "Граница: делить оркестратора и воркеров, считать цену решённой задачи"
    ],
    [
      "02",
      "Контекст (окно на миллион)",
      "Внимание проседает в середине длинного входа, а каждый лишний килобайт оплачивается на следующем ходе.",
      "Граница: компакшн задолго до края окна и замер на своих задачах"
    ],
    [
      "03",
      "Рассуждения (effort на максимум)",
      "Модель находит ответ сразу, но тратит лимит на сомнения; смена effort посреди диалога бьёт по кэшу.",
      "Граница: средний effort по умолчанию, максимум — как явная эскалация"
    ]
  ];
  return (
    <figure className={`${styles.figure} not-prose`} aria-labelledby="excessiveness-cycle-caption">
      <figcaption id="excessiveness-cycle-caption" className={styles.caption}>
        Три волны избыточности в агентных сценариях
      </figcaption>
      <p className={styles.lead}>Каждый раз ручку выкручивают в максимум — и счёт растёт быстрее пользы.</p>
      <ol className={styles.stages}>
        {waves.map(([number, title, detail, bound]) => (
          <li key={number} className={styles.stage}>
            <span className={styles.number} aria-hidden="true">{number}</span>
            <div>
              <strong>{title}</strong>
              <p>{detail}</p>
              <span className={styles.evidence}>{bound}</span>
            </div>
          </li>
        ))}
      </ol>
      <p className={styles.footer}>Одного ума модели недостаточно: бюджет определяют ограничения вокруг неё.</p>
    </figure>
  );
}

export function HarnessFitDiagram() {
  return (
    <figure className={`${styles.figure} not-prose`} aria-labelledby="harness-fit-caption">
      <figcaption id="harness-fit-caption" className={styles.caption}>
        Почему переезд между моделями ломает процесс
      </figcaption>
      <div className={styles.comparison}>
        <div className={styles.unbounded}>
          <p className={styles.label}>«Выкрутим самую умную модель»</p>
          <p className={styles.loop}>Одна модель <span aria-hidden="true">→</span> Чужая упряжка <span aria-hidden="true">→</span> Старый промпт</p>
          <p>Тяжёлая модель сжигает полподписки на рутине, чужой харнесс режет качество, а промпт от GPT срывает тормоза у Claude.</p>
          <div className={styles.return}>↻ Квартальная смена лидера превращается в переделку всего процесса</div>
        </div>
        <div className={styles.bounded}>
          <p className={styles.label}>Контур под задачу</p>
          <p className={styles.loop}>Модель <span aria-hidden="true">+</span> Упряжка <span aria-hidden="true">+</span> Правила</p>
          <ul className={styles.outcomes}>
            <li><span>Роль модели</span><strong>Оркестратор для плана, воркер или workflow для рутины</strong></li>
            <li><span>Упряжка и компакшн</span><strong>Родной харнесс или RL-адаптер; сжатие до деградации</strong></li>
            <li><span>Глубина рассуждений</span><strong>Средний effort по умолчанию, эскалация по сложности</strong></li>
            <li><span>Инструкции под характер</span><strong>Ограничения для проактивных моделей, рамки глубины для дотошных</strong></li>
          </ul>
        </div>
      </div>
      <p className={styles.footer}>В бенчмарке и в проде всегда работает связка: модель + упряжка + effort + инструкции.</p>
    </figure>
  );
}
