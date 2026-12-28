import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { PlatformMapViewModel } from "@/lib/content-v3/view-models";
import type { ChapterId, Handbook } from "@/lib/content-v3/handbook";

type Decision = {
  topic?: ChapterId;
  title: string;
  owner: string;
  question: string;
  check: string;
  next?: { href: string; action: string };
};

const decisions: Record<string, Decision> = {
  "strategy-boundaries": {
    title: "Продукт и границы платформы",
    owner: "Руководитель продукта",
    question: "Как понять, помог ли черновик ответа?",
    check: "Оператор мог отправить ответ как есть, а мог переписать его целиком. На шлюзе в обоих случаях HTTP 200. Команда продукта решает, что считать полезным черновиком, и связывает оценку оператора с номером обращения.",
    next: { href: "/ai-platform/#templates", action: "Заполнить карточку сценария" }
  },
  "control-plane": {
    topic: "admission",
    title: "Доступ и маршрутизация",
    owner: "Команда шлюза",
    question: "Почему отчёт попал в одну очередь с чатом поддержки?",
    check: "Найдите в трассе тип задачи, правило выбора пула и остаток квоты. Если шлюз отправил отчёт в пул чата по ошибке, исправьте правило. Если выбран нужный пул, передайте дежурному по инференсу имя реплики и время поступления запроса.",
    next: { href: "/ai-platform/#retries", action: "Посчитать, сколько работы добавили повторы" }
  },
  "inference-plane": {
    title: "Инференс",
    owner: "Команда инференса",
    question: "Почему первый токен пришлось ждать 1,2 секунды?",
    check: "Сравните время ожидания в очереди с длительностью prefill. Если выросла очередь, выясните, чем занята реплика. Если дольше обрабатывался промпт, проверьте его длину и число токенов из кэша."
  },
  "context-agent-runtime": {
    topic: "tool-execution",
    title: "Контекст и агенты",
    owner: "Разработчик агента и владелец инструмента",
    question: "После таймаута появилась вторая заявка. Кто её создал?",
    check: "Разработчик агента сверяет ключи, с которыми ушли оба запроса. Разработчик инструмента проверяет, сколько заявок сохранил сервис по каждому ключу. Защищать от повторной записи нужно там, где создают заявку.",
    next: { href: "/ai-platform/#tool-call", action: "Повторить запрос с тем же и с новым ключом" }
  },
  "quality-lifecycle": {
    title: "Качество и выпуск",
    owner: "Владелец сценария и дежурный по выпуску",
    question: "Общая оценка выросла. Кто может остановить выпуск?",
    check: "Владелец сценария заранее определяет, какие ошибки остановят выпуск. Например, операторы должны принимать хотя бы 90% ответов по возвратам. Если доля упадёт ниже порога, дежурный сверит версии модели, промпта и маршрута и вернёт прежнюю конфигурацию.",
    next: { href: "/ai-platform/#quality", action: "Проверить порог на возвратах" }
  },
  "operations-economics": {
    topic: "unit-economics",
    title: "Эксплуатация и экономика",
    owner: "Владелец бюджета и команда продукта",
    question: "Почему вызов подешевел, а решённая задача подорожала?",
    check: "Возьмите одну группу обращений. Владелец бюджета покажет, сколько стоили все попытки, включая неудачные. Команда продукта посчитает, сколько обращений удалось закрыть и что пришлось доделать вручную.",
    next: { href: "/ai-platform/#unit-cost", action: "Посчитать цену решённой задачи" }
  },
  "security-ownership": {
    title: "Данные и ответственность",
    owner: "Владелец данных и команда платформы",
    question: "Можно ли отправить документ резервной модели?",
    check: "Владелец данных указывает, где разрешено обрабатывать документ и что можно писать в журнал. Шлюз проверяет те же условия при переходе на резерв. Если все разрешённые маршруты недоступны, у оператора должна быть возможность продолжить работу вручную.",
    next: { href: "/blog/ai-platform-before-gpu", action: "ИИ-платформа начинается не с GPU" }
  }
};

export function PlatformMap({ model, book }: { model: PlatformMapViewModel; book: Handbook }) {
  const chapters = book.flatMap(part => part.chapters);
  return (
    <section id="responsibility" aria-labelledby="areas-heading" className="platform-areas">
      <h2 id="areas-heading" className="atlas-section-title">Кто за что отвечает</h2>
      <p className="mt-3 mb-8 max-w-2xl leading-7 text-muted-foreground">
        Для каждой проблемы указано, кто принимает решение и какие данные нужно собрать для проверки.
      </p>
      {model.areas.map((area) => {
        const { title, owner, question, check, next, topic } = decisions[area.entityId];
        const chapter = chapters.find(item => item.id === (topic ?? area.entityId));
        return (
          <details key={area.entityId} data-platform-area={area.entityId}>
            <summary>
              <span className="font-mono text-xs text-primary">{area.index}</span>
              <strong>{title}</strong>
              <span>{owner}</span>
              <Plus size={19} aria-hidden />
            </summary>
            <div>
              <h3>{question}</h3>
              <p>{check}</p>
              {area.href && chapter ? (
                <Link href={chapter.href} data-area-link={area.entityId} data-area-status={area.statusLabel}>
                  {chapter.title}<ArrowRight size={16} aria-hidden />
                </Link>
              ) : null}
              {next && (
                <Link prefetch={false} href={next.href}>{next.action}<ArrowRight size={16} aria-hidden /></Link>
              )}
            </div>
          </details>
        );
      })}
    </section>
  );
}
