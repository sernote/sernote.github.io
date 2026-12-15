import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";

import type { PlatformLandingViewModel } from "@/lib/content-v3/view-models";
import s from "./book.module.css";

export const worksheets = [
  ["ai-scenario.md", "Карточка сценария", "Что может сделать помощник и где нужно решение человека. Внутри есть пример для службы поддержки."],
  ["ai-migration.md", "API или свой сервер", "Сравните расходы и проверьте, хватит ли мощности в час пик."],
  ["ai-evals.jsonl", "Пять задач для оценки", "Проверьте, когда помощник объясняет правила возврата, в каких случаях уточняет детали и когда зовёт специалиста."],
  ["ai-release.md", "Выпуск и откат", "Сравните ответы попарно и решите, когда вернуть прежнюю версию."],
  ["ai-costs.csv", "Стоимость результата", "Сверьте расходы на тысячу обращений и цену одного принятого ответа."],
  ["ai-incident.md", "Журнал инцидента", "Запишите, какие задачи пострадали, что изменилось и как проверить каждую версию причины сбоя."]
] as const;

export function PlatformStart({ introduction }: Pick<PlatformLandingViewModel, "introduction">) {
  return (
    <section id="start" className={s.materials} aria-labelledby="templates">
      <h2 id="templates">Шаблоны для работы</h2>
      <p>В <a href="#meeting">примере со встречей</a> проверяем, сколько задач создаст помощник после обрыва связи. В примере с магазином разбираемся, почему он пообещал принять обратно кружку с инициалами. Правила магазина есть в карточке сценария, тестах и на <Link href="/ai-platform/map/#architecture" prefetch={false}>схеме поиска</Link>.</p>
      {worksheets.map(([file, title, summary]) => (
        <a className={s.row} key={file} href={"/files/" + file} download={file}>
          <span className={s.file}>{file.split(".")[1].toUpperCase()}</span>
          <span className={s.name}><strong>{title}</strong><span>{summary}</span></span>
          <Download size={19} aria-hidden />
        </a>
      ))}
      {introduction && <Link className={s.essay} href={introduction.href}>{introduction.title} <ArrowUpRight size={16} aria-hidden /></Link>}
    </section>
  );
}
