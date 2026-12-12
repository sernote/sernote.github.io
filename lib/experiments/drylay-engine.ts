import { sanitize } from "@ser_no/drylay/types.js";
import { withSets } from "@ser_no/drylay/experiments/variants.js";
import { aggregate, runOnce } from "@ser_no/drylay/experiments/run.js";
import scenario from "@ser_no/drylay/cases/timestamp-in-prompt/scenario.json";
import { runs, type Comparison, type DrylayInputs } from "./drylay";

/** Same warmup, window and traffic as drylay case run timestamp-in-prompt. */
export function comparePrefixes({ replicas, rps }: DrylayInputs, progress: (n: number) => void): Comparison {
  const graph = withSets(sanitize(scenario), [`pool:@llm=${replicas}`, `@source.rps=${rps}`]);
  const a = [];
  const b = [];

  for (let i = 0; i < runs / 2; i++) {
    const window = { seed: 7 + i, duration: 600, warmup: 60 };
    a.push(runOnce(graph, { ...window, events: [] }));
    progress(a.length + b.length);
    b.push(runOnce(graph, { ...window, events: [{ t: 0, do: "bust", node: "Product teams" }] }));
    progress(a.length + b.length);
  }
  return { a: aggregate(a).mean, b: aggregate(b).mean };
}
