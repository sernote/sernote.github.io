import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";

import { cn } from "@/lib/utils";
import { MdxCodeBlock, MdxHeading } from "@/components/editorial/mdx-copy";
import { CacheRoutingLab } from "@/components/tools/cache-routing-lab";
import { Callout } from "@/components/handbook/callout";
import { Checklist } from "@/components/handbook/checklist";
import { DecisionMatrix } from "@/components/handbook/decision-matrix";
import { MaturityModel } from "@/components/handbook/maturity-model";
import { BlockDiagram, FlowDiagram, StackDiagram } from "@/components/handbook/pattern-diagrams";
import { PlatformMap } from "@/components/handbook/platform-map";

export function getMDXComponents(components?: MDXComponents, locale: "ru" | "en" = "ru") {
  return {
    ...defaultMdxComponents,
    table: (props) => (
      <div
        role="region"
        tabIndex={0}
        aria-label={locale === "en" ? "Scrollable table" : "Прокручиваемая таблица"}
        className="mdx-table-scroll my-6 w-full max-w-full overflow-x-auto border border-border"
      >
        <table {...props} className={cn("m-0 border-collapse border-0", props.className)} />
      </div>
    ),
    ...(locale === "ru" && {
      pre: MdxCodeBlock,
      h1: (props: React.ComponentProps<"h2">) => <MdxHeading as="h1" {...props} />,
      h2: (props: React.ComponentProps<"h2">) => <MdxHeading as="h2" {...props} />,
      h3: (props: React.ComponentProps<"h2">) => <MdxHeading as="h3" {...props} />,
      h4: (props: React.ComponentProps<"h2">) => <MdxHeading as="h4" {...props} />,
      h5: (props: React.ComponentProps<"h2">) => <MdxHeading as="h5" {...props} />,
      h6: (props: React.ComponentProps<"h2">) => <MdxHeading as="h6" {...props} />,
    }),
    Callout,
    CacheRoutingLab,
    Checklist,
    DecisionMatrix,
    FlowDiagram,
    BlockDiagram,
    StackDiagram,
    MaturityModel,
    PlatformMap,
    ...components
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
