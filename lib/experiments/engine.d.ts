// Public JS files in @ser_no/drylay 0.2.2. Only the subset used by this case.
declare module "@ser_no/drylay/types.js" {
  export type Graph = { readonly graph: unique symbol };
  export function sanitize(scenario: unknown): Graph;
}

declare module "@ser_no/drylay/experiments/variants.js" {
  import type { Graph } from "@ser_no/drylay/types.js";
  export function withSets(graph: Graph, sets: string[]): Graph;
}

declare module "@ser_no/drylay/experiments/run.js" {
  import type { Graph } from "@ser_no/drylay/types.js";
  import type { DrylayMetrics } from "@/lib/experiments/drylay";
  type Run = { s: DrylayMetrics };
  type Options = {
    seed: number;
    duration: number;
    warmup: number;
    events: Array<{ t: number; do: "bust"; node: string }>;
  };
  export function runOnce(graph: Graph, options: Options): Run;
  export function aggregate(runs: Run[]): { mean: DrylayMetrics };
}
