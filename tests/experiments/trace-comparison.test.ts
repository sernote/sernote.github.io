import { describe, expect, it } from "vitest";
import {
  compareTraces, initialTraces, inspectTrace, pastedTimes, sampleId, traceNote, traceValues
} from "@/lib/experiments/trace-comparison";
import { timeline, traces } from "@/lib/experiments/request-path";

describe("comparison of non-overlapping times", () => {
  it("keeps the four map examples and the editor in sync", () => {
    for (const item of traces) {
      const values = traceValues(item);
      const { ttft, total } = timeline(item);
      expect(sampleId(values)).toBe(item.id);
      const { report } = compareTraces([values, values]);
      expect(report!.ttft).toMatchObject({ a: ttft, b: ttft, delta: 0 });
      expect(report!.total).toMatchObject({ a: total, b: total, delta: 0 });
      expect(inspectTrace(report!, "total").focus).toBeUndefined();
    }
  });

  it("explains how the two 1.2 s traces in the chapter differ", () => {
    const { report } = compareTraces(initialTraces);
    expect(report!.ttft).toMatchObject({ a: 1200, b: 1200, delta: 0 });
    expect(report!.total.a).toBe(2400);
    expect(report!.ttft.increased[0].id).toBe("prefill");
    expect(report!.ttft.decreased[0].id).toBe("queue");
    expect(traceNote(report!, "ttft")).toContain("| Очередь | 965 | 65 | -900 |");
    expect(traceNote(report!, "ttft").replaceAll(" ", "")).toContain("| Prefill | 185 | 1085 | +900 |");
  });

  it("distinguishes first token from end-to-end even when generation gets slower", () => {
    const { report } = compareTraces([traceValues(traces[0]), traceValues(traces[3])]);
    expect(inspectTrace(report!, "ttft").finding).toContain("после первого токена");
    expect(inspectTrace(report!, "total").focus?.id).toBe("decode");
    expect(report!.total.delta).toBe(1900);
  });

  it("handles ties and sub-ms intervals without rounding away changes", () => {
    const a = ["0", "0", "0", "0,001", "0,3", "5", "0"];
    const b = ["0.1", "0.1", "0", "0.001", "0.1", "0", "0"];
    const { report } = compareTraces([a, b]);
    expect(report!.ttft.delta).toBe(0);
    expect(report!.ttft.increased.map(item => item.id)).toEqual(["context", "gateway"]);
    expect(report!.total.delta).toBe(-5);
    expect(sampleId(b)).toBe("custom");
  });

  it("rejects missing, negative and wholly empty traces while allowing absent stages", () => {
    for (const first of [[], ["-1", ...initialTraces[0].slice(1)], Array(7).fill("0")]) {
      expect(compareTraces([first, initialTraces[1]]).report).toBeNull();
    }
    expect(compareTraces([["0", "0", "0", "0", "0", "42", "0"], initialTraces[1]]).report?.ttft.a).toBe(0);
  });

  it("pastes only a complete column or pair in stage order, preserving the other side", () => {
    const [a, b] = initialTraces;
    expect(pastedTimes(a.join("\r\n"), 1, [a, b])).toEqual([a, a]);
    expect(pastedTimes(a.map((v, i) => `${v}\t${b[i]}\n`).join(""), 0, [b, a])).toEqual([a, b]);
    for (const value of ["23\n", a.slice(1).join("\n"), "header\n" + a.join("\n"), a.join("\n") + "\t4", "12\n\n" + a.slice(2).join("\n")]) {
      expect(pastedTimes(value, 0, [a, b])).toBeNull();
    }
  });
});
