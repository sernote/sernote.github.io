import { Children, isValidElement, type ComponentProps } from "react";

type ChecklistProps = {
  items: string[];
};

export function Checklist({ items }: ChecklistProps) {
  return (
    <ul className="my-6 grid gap-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 rounded-md border border-border bg-card/55 p-3 text-sm">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border border-primary/40 font-mono text-[10px] text-primary">
            ✓
          </span>
          <span className="text-muted-foreground">{item}</span>
        </li>
      ))}
    </ul>
  );
}


/** Keep GFM syntax in chapters, while letting readers tick off the steps locally. */
export function HandbookListItem({ children, ...props }: ComponentProps<"li">) {
  if (props.className?.includes("task-list-item")) {
    const [box, ...label] = Children.toArray(children);
    if (isValidElement<ComponentProps<"input">>(box) && box.type === "input" && box.props.type === "checkbox") {
      return (
        <li {...props}>
          <label>
            <input type="checkbox" defaultChecked={box.props.checked ?? box.props.defaultChecked} />
            <span>{label}</span>
          </label>
        </li>
      );
    }
  }
  return <li {...props}>{children}</li>;
}
