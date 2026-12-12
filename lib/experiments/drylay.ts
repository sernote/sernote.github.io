import example from "@ser_no/drylay/cases/timestamp-in-prompt/case.json";

export type DrylayInputs = Readonly<{ rps: number; replicas: number }>;
export type DrylayMetrics = Pick<typeof example.golden.a, "hit" | "ttft95" | "peak" | "okShare" | "perHour" | "perReq">;
export type Comparison = Readonly<{ a: DrylayMetrics; b: DrylayMetrics }>;
export type LabMessage =
  | { type: "progress"; completed: number }
  | { type: "result"; comparison: Comparison };

export const defaults: DrylayInputs = { rps: 5.5, replicas: 3 };
export const baseline: Comparison = example.golden;
export const runs = example.run.seeds * 2;
