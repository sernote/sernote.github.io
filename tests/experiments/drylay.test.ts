import { describe, expect, it } from "vitest";
import { baseline, defaults, runs, type DrylayMetrics } from "@/lib/experiments/drylay";
import { comparePrefixes } from "@/lib/experiments/drylay-engine";

describe("Embedded drylay simulation", () => {
  it("reproduces the package reference case, reporting both variants for every seed", () => {
    const progress: number[] = [];
    const result = comparePrefixes(defaults, (n) => progress.push(n));
    expect(progress).toEqual(Array.from({ length: runs }, (_, i) => i + 1));
    const keys: (keyof DrylayMetrics)[] = ["ttft95", "hit", "perHour", "perReq", "peak", "okShare"];
    for (const variant of ["a", "b"] as const) {
      for (const key of keys) {
        expect(result[variant][key]).toBeCloseTo(baseline[variant][key], key === "perReq" ? 8 : 5);
      }
    }
  }, 60000);
});
