import { Children, isValidElement, type ComponentProps, type ReactNode } from "react";

import { ReaderTable } from "@/components/editorial/reader-table";
import s from "./chapter-table.module.css";

function elements(children: ReactNode) {
  return Children.toArray(children).filter(child => isValidElement<ComponentProps<"td">>(child));
}

/** GFM uses right alignment for the numeric columns. Keep those side by side.
 * For text matrices, carry the headings down to each row for narrow screens. */
export function ChapterTable(props: ComponentProps<"table">) {
  const [head, body] = elements(props.children);
  const header = elements(head?.props.children)[0];
  const labels = elements(header?.props.children);
  const numeric = labels.some(({ props }) => props.align === "right" || props.style?.textAlign === "right");

  if (!numeric && labels.length === 3 && body) {
    return (
      <ReaderTable className={[s.table, s.matrix].join(" ")} role="table">
        <thead role="rowgroup">
          <tr role="row">{labels.map((label, i) => (
            <th scope="col" role="columnheader" key={i}>{label.props.children}</th>
          ))}</tr>
        </thead>
        <tbody role="rowgroup">
          {elements(body.props.children).map((row, i) => (
            <tr role="row" key={i}>
              {elements(row.props.children).map((cell, j) => j === 0 ? (
                <th key={j} scope="row" role="rowheader">{cell.props.children}</th>
              ) : (
                <td key={j} role="cell">
                  <span aria-hidden className={s.label}>{labels[j].props.children}</span>
                  {cell.props.children}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </ReaderTable>
    );
  }

  return <ReaderTable {...props} className={[s.table, numeric ? s.numbers : s.pairs].join(" ")} />;
}
