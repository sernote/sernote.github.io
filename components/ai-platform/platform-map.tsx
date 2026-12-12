import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { PlatformMapViewModel } from "@/lib/content-v3/view-models";

const decisions: Record<string, { title: string; question: string; detail: string }> = {
  "strategy-boundaries": {
    title: "Продукт и границы платформы",
    question: "Какой результат нужен человеку?",
    detail: "Например, сотрудник хочет отправить ответ клиенту. Продукт выбирает, что считать успехом, и задаёт допустимое ожидание. Отдельно решите, что стоит вынести в общий сервис для нескольких команд."
  },
  "control-plane": {
    title: "Доступ и маршрутизация",
    question: "Какие модели доступны для этой задачи?",
    detail: "Команда платформы определяет лимиты, разрешённые маршруты и условия переключения. Сохраните версию правила и причину выбора реплики. Тогда при разборе задержки будет видно, как запрос оказался в очереди."
  },
  "inference-plane": {
    title: "Инференс",
    question: "Чего ждёт запрос после выбора реплики?",
    detail: "Здесь решается, какие запросы попадут в следующий пакет, сколько памяти они займут и что можно взять из кэша. Сравнивайте время в очереди, обработку входа и скорость выдачи токенов отдельно."
  },
  "context-agent-runtime": {
    title: "Контекст и агенты",
    question: "Что попало во вход на очередном шаге?",
    detail: "Разработчик агента управляет поиском, списком инструментов и остановкой цикла. Сравните состав и порядок частей промпта на двух соседних шагах. Перестановка инструментов может лишить запрос общего префикса."
  },
  "quality-lifecycle": {
    title: "Качество и выпуск",
    question: "Стали отвечать быстрее. Что с качеством?",
    detail: "До смены модели, промпта или маршрута зафиксируйте набор задач и критерии успеха. Сравните долю решённых задач, ошибки и время до результата. Заранее определите, при каком ухудшении вернёте прежнюю версию."
  },
  "operations-economics": {
    title: "Эксплуатация и экономика",
    question: "Сколько стоит один полезный ответ?",
    detail: "Свяжите вызовы модели, повторы и обращения к инструментам с одной задачей. Разделите расходы за период на число успешно завершённых задач за тот же период. По отдельности сравните короткий чат и длинные сессии."
  },
  "security-ownership": {
    title: "Данные и ответственность",
    question: "Где можно обрабатывать запрос и кто отвечает за сбой?",
    detail: "До запуска определите, какие данные допустимы в каждой модели и в журналах. Укажите, кто может остановить маршрут, кто расследует ошибку и кто принимает решение о возврате в работу."
  }
};

export function PlatformMap({ model }: { model: PlatformMapViewModel }) {
  return (
    <section aria-labelledby="areas-heading" className="platform-areas">
      <h2 id="areas-heading" className="atlas-section-title">Кто за что отвечает</h2>
      <p className="mt-3 mb-8 max-w-2xl leading-7 text-muted-foreground">
        Один запрос затрагивает несколько команд. Откройте вопрос, чтобы увидеть, какое решение нужно принять и какие данные помогут.
      </p>
      {model.areas.map((area) => {
        const decision = decisions[area.entityId];
        return (
          <details key={area.entityId} data-platform-area={area.entityId}>
            <summary>
              <span className="font-mono text-xs text-primary">{area.index}</span>
              <strong>{decision.title}</strong>
              <span>{decision.question}</span>
              <Plus size={19} aria-hidden />
            </summary>
            <div>
              <p>{decision.detail}</p>
              {area.href ? (
                <Link href={area.href} data-area-link={area.entityId}>
                  {area.title}<ArrowRight size={16} aria-hidden />
                  <small data-area-status={area.statusLabel}>{area.statusLabel}</small>
                </Link>
              ) : null}
            </div>
          </details>
        );
      })}
    </section>
  );
}
