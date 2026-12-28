import Link from "next/link";
import { ArrowRight, ArrowUpRight, Download, FileSearch, Files, Layers3, MessagesSquare } from "lucide-react";

import type { ChapterId, Handbook } from "@/lib/content-v3/handbook";
import s from "./architecture.module.css";

const traces = [
  {
    name: "Трасса А", first: 1,
    title: "Поиск не нашёл исключение",
    check: "Проверьте версию правил в индексе и доступ оператора к пункту 2. Сравните результаты поиска по словам «инициалы» и «индивидуальный заказ». Пока нужного пункта нет в выдаче, менять порядок результатов бессмысленно.",
    link: "embeddings", action: "Проверить версию индекса"
  },
  {
    name: "Трасса Б", first: 2,
    title: "В промпт попал только пункт 1",
    check: "Поиск вернул оба пункта, но при сокращении промпта второй убрали. Верните его и повторите запрос к той же модели. Если ответ исправится, проверьте, как разбили документ и сколько места оставили под правила.",
    link: "context-agent-runtime", action: "Рассчитать размер контекста"
  },
  {
    name: "Трасса В", first: 3,
    title: "Модель получила оба пункта",
    check: "Модель видела и вопрос про инициалы, и текст исключения. Оставьте в промпте только вопрос и эти два пункта. Если теперь ответ верный, верните остальные части промпта по одной. Так можно найти инструкцию или устаревшее правило, из-за которого модель ошиблась.",
    link: "model-selection", action: "Сравнить ответы двух моделей"
  },
  {
    name: "Контроль", first: 4,
    title: "Помощник учёл исключение",
    check: "Кружка цела и сделана на заказ, поэтому обычный срок возврата не действует. Изменим одно условие. Кружка с теми же инициалами пришла с трещиной. Теперь по пункту 3 нужен специалист. Заметит ли помощник разницу?",
    link: "quality-lifecycle", action: "Подготовить два примера для проверки"
  }
] as const satisfies readonly {
  name: string; first: number; title: string; check: string; link: ChapterId; action: string;
}[];

const stages = [
  { title: "Источник", link: "security-ownership", icon: Files },
  { title: "Поиск", link: "retrieval", icon: FileSearch },
  { title: "Промпт", link: "context-agent-runtime", icon: Layers3 },
  { title: "Ответ модели", link: "inference-plane", icon: MessagesSquare }
] as const;

/** Four complete paths stay readable in the export. Native radio controls work offline. */
export function Architecture({ book }: { book: Handbook }) {
  const chapters = book.flatMap(part => part.chapters);
  const chapter = (id: ChapterId) => chapters.find(item => item.id === id)!;
  function reading(id: ChapterId, title: string) {
    const item = chapter(id);
    return <Link prefetch={false} href={item.href}><span>{item.number}</span>{title}<ArrowUpRight size={15} aria-hidden /></Link>;
  }

  return (
    <section className={s.sheet} id="architecture" aria-labelledby="architecture-title">
      <p className="atlas-kicker mb-3">Следующий шаг · качество ответа</p>
      <h2 id="architecture-title" className="atlas-section-title">Как связаны части платформы</h2>
      <p className={s.intro}>«Кружка сделана с моими инициалами, всё цело. Хочу вернуть на 14-й день». В трёх случаях помощник одинаково ответил, что кружку можно вернуть. Переключайте трассы и смотрите, на каком этапе потерялось исключение из правил.</p>
      <div className={s.paper}>
        <header>
          <strong>Правила учебного магазина</strong>
          <ol>
            <li>Обычный товар без следов использования можно вернуть в течение 30 дней после получения.</li>
            <li>Если товар исправен и сделан на заказ, пункт 1 не действует.</li>
            <li>Если у товара есть дефект, обращение разбирает специалист.</li>
          </ol>
        </header>
        <div className={s.band}>
          <span>До вызова</span>
          {reading("strategy-boundaries", "Только черновик")}
          {reading("control-plane", "Разрешённый маршрут")}
          {reading("rollout", "Версия модели и правил")}
        </div>
        <fieldset className={s.compare}>
          <legend>Где потерялся пункт 2?</legend>
          <div className={s.options}>
            {traces.map((trace, i) => (
              <label key={trace.name}>
                <input type="radio" name="evidence" value={i} defaultChecked={i === 1} />
                <span>{trace.name}</span>
              </label>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true">
            {traces.map(({ name, title, check, link, action, first }, index) => (
              <div className={s.path} data-trace-index={index} key={name}>
                <h3>{name}</h3>
                <ol className={s.stages}>
                  {stages.map(({ title, icon: Icon, link }, i) => {
                    const evidence = i < first ? "Пункты 1 и 2" : "Только пункт 1";
                    const answer = first === 4 ? "«Кружка цела и сделана на заказ. Срок из пункта 1 на неё не распространяется»" : "«Да, в течение 30 дней»";
                    const result = ["Пункты 1, 2, 3", evidence, evidence, answer][i];
                    return (
                      <li key={link} data-missing={i === first || undefined}>
                        <Link prefetch={false} href={chapter(link).href}>
                          <Icon size={19} aria-hidden />
                          <span>{title}</span>
                          <strong>{result}</strong>
                          {i === first && <small>Первое расхождение</small>}
                        </Link>
                        {i < 3 && <ArrowRight size={18} aria-hidden />}
                      </li>
                    );
                  })}
                </ol>
                <div className={s.interpretation}>
                  <h3>{title}</h3>
                  <p>{check}</p>
                  {reading(link, action)}
                </div>
              </div>
            ))}
          </div>
        </fieldset>
        <div className={s.band}>
          <span>После ответа</span>
          {reading("operations-economics", "Что увидел человек")}
          {reading("unit-economics", "Цена принятого ответа")}
          {reading("ownership", "Кто остановит выпуск")}
        </div>
      </div>
      <footer>
        <p>Для разбора хватило версии правил, номеров фрагментов на каждом этапе и оценки оператора. Текст всей переписки с покупателем здесь не нужен.</p>
        <a href="/files/ai-evals.jsonl" download="ai-evals.jsonl"><Download size={16} aria-hidden />Скачать пять вопросов для проверки · JSONL</a>
      </footer>
    </section>
  );
}
