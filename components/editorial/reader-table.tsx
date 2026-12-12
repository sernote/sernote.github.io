"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";

export function ReaderTable(props: ComponentProps<"table">) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scrollLabel, setScrollLabel] = useState<string>();

  useEffect(() => {
    const box = viewport.current!;
    const table = box.querySelector("table")!;
    const tables = (box.closest("article") ?? document).querySelectorAll("table");
    const position = Array.from(tables).indexOf(table) + 1;
    const label = `Таблица ${position} с горизонтальной прокруткой`;
    function measure() {
      const extent = box.scrollWidth - box.clientWidth;
      setScrollLabel(extent > 1 ? label : undefined);
      box.toggleAttribute("data-more-left", box.scrollLeft > 1);
      box.toggleAttribute("data-more-right", extent - box.scrollLeft > 1);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(table);
    box.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      box.removeEventListener("scroll", measure);
    };
  }, []);

  return (
    <div
      className="reader-table relative overflow-auto prose-no-margin my-6"
      ref={viewport}
      tabIndex={scrollLabel ? 0 : undefined}
      role={scrollLabel ? "region" : undefined}
      aria-label={scrollLabel}
    >
      <table {...props} />
    </div>
  );
}
