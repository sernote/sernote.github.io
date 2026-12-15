"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { BookOpenText, Calculator, FileDown, FlaskConical, Waypoints } from "lucide-react";
import { useHandbookLocation, modeFor } from "./handbook-location";
import s from "./handbook-modes.module.css";

export function HandbookModes({ situations, contents, meeting, metrics, templates }: {
  situations: ReactNode;
  contents: ReactNode;
  meeting: ReactNode;
  metrics: ReactNode;
  templates: ReactNode;
}) {
  const location = useHandbookLocation();
  const current = location === null ? null : modeFor(location);
  const previous = useRef(current);
  useLayoutEffect(() => {
    // WebKit attempts the native fragment scroll before React reveals the new panel.
    // Leave in-place exercise changes and normal history restoration alone.
    if (location && current !== previous.current && previous.current) {
      document.getElementById(location)?.scrollIntoView({ behavior: "instant" });
    }
    previous.current = current;
  }, [current, location]);
  const modes = [
    { id: "situations", title: "Лаборатория", hint: "10 экспериментов", icon: FlaskConical, panel: situations },
    { id: "contents", title: "Книга", hint: "7 частей · 26 глав", icon: BookOpenText, panel: contents },
    { id: "meeting", title: "Сквозной кейс", short: "Кейс", hint: "8 шагов", icon: Waypoints, panel: meeting },
    { id: "metrics", title: "Метрики", hint: "12 расчётов", icon: Calculator, panel: metrics },
    { id: "templates", title: "Шаблоны", hint: "6 файлов", icon: FileDown, panel: templates }
  ];

  return (
    <div className={s.manual} data-manual="" data-mode={current}>
      <nav className={s.modes} aria-label="Разделы хэндбука">
        <div className="atlas-frame">
          {modes.map(({ id, title, short, hint, icon: Icon }) => (
            <a href={"#" + id} key={id} aria-current={id === current ? "location" : undefined}>
              <Icon size={21} strokeWidth={1.65} aria-hidden />
              <span>
                {short ? <><span className={s.long}>{title}</span><span className={s.short}>{short}</span></> : title}
                <small>{hint}</small>
              </span>
            </a>
          ))}
        </div>
      </nav>
      <div className="atlas-frame">
        {modes.map(({ id, panel }) => (
          <div key={id} data-panel={id} hidden={current !== null && current !== id} className={s.panel}>
            {panel}
          </div>
        ))}
      </div>
    </div>
  );
}
