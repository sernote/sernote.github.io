import { describe, expect, it } from "vitest";
import {
  compareCosts, defaultCosts, estimateQueue, qualityAt, queueAfterPeak, readNumber, retryWrite, unitCost
} from "@/lib/experiments/platform-decisions";

describe("AI platform decision lab", () => {
  it("distinguishes clearing the backlog from just matching capacity", () => {
    expect(queueAfterPeak(10)).toEqual({ rate: 4, emptyAt: null, pending: 360 });
    expect(queueAfterPeak(6)).toEqual({ rate: 0, emptyAt: null, pending: 120 });
    expect(queueAfterPeak(5)).toEqual({ rate: -1, emptyAt: 120, pending: 60 });
    expect(queueAfterPeak(0)).toEqual({ rate: -6, emptyAt: 20, pending: 0 });
  });

  it("keeps the queue scale stable when dragging and handles a saturated pool", () => {
    const inputs = { initial: "10", arrivals: "30", capacity: "25" };
    const a = estimateQueue(inputs, 0)!;
    const b = estimateQueue(inputs, 30)!;
    expect(a.max).toBe(b.max);
    expect(a.pending).toBe(310);
    expect(b.max).toBeGreaterThanOrEqual(b.pending);
    expect(estimateQueue({ ...inputs, initial: "" }, 10)).toBeNull();
    expect(estimateQueue({ ...inputs, capacity: "100" }, 0)?.pending).toBe(0);
  });

  it("reads decimal commas and grouped figures without coercing partial inputs to zero", () => {
    expect(readNumber(" 1 000,15 ", 2)).toBe(1000.15);
    expect(readNumber("0.125", 3)).toBe(0.125);
    for (const text of ["", " ", "-1", "1e3", "NaN", "Infinity", "2,3,5", "1 20", "1.", "1.012", "1000001"]) {
      expect(readNumber(text, 2)).toBeNull();
    }
  });

  it("charges every attempt against successful tasks only", () => {
    expect(compareCosts(...defaultCosts).result).toEqual({ before: 5, after: 6, relative: 20, maxPrice: 2.08 });
    expect(unitCost({ price: "0.29", calls: "100", solved: "100" })).toMatchObject({ spend: 29, cost: 0.29 });
    const [a, b] = defaultCosts;
    expect(compareCosts({ ...a, price: "0" }, b).result?.relative).toBeNull();
    expect(compareCosts(a, { ...b, price: "2.08" }).result!.after).toBeLessThanOrEqual(5);
    expect(compareCosts(a, { ...b, price: "2.09" }).result!.after).toBeGreaterThan(5);
    expect(compareCosts(b, b).result?.maxPrice).toBe(2.5);
    expect(compareCosts(a, { ...b, solved: "0" }).result).toBeNull();
    for (const solved of ["1.1", "1201", "", "-42"]) {
      expect(unitCost({ ...a, solved }).invalid.solved).toBe(true);
    }
  });

  it("holds the critical criterion fixed as workload mix changes", () => {
    expect(qualityAt(10)).toEqual({ before: 81.6, after: 84.6, passed: false });
    expect(qualityAt(20)).toEqual({ before: 83.2, after: 83.2, passed: false });
    expect(qualityAt(50).after).toBeLessThan(qualityAt(50).before);
    expect(qualityAt(100).after).toBe(72);
    expect(qualityAt(10, 89).passed).toBe(false);
    expect(qualityAt(10, 90)).toEqual({ before: 81.6, after: 86.4, passed: true });
  });

  it("keeps a timeout distinct from the result of the first write", () => {
    expect(retryWrite(true, false).count).toBe(2);
    expect(retryWrite(true, true)).toMatchObject({ count: 1, second: "Вернулась №741" });
    expect(retryWrite(false, false)).toEqual(retryWrite(false, true));
    expect(retryWrite(true, true, false).count).toBe(2);
    expect(retryWrite(false, false).count).toBe(1);
  });
});
