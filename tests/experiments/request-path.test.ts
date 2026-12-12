import { expect, it } from "vitest";
import { readSelection, timeline, traces } from "@/lib/experiments/request-path";

it("distinguishes a slow queue, a missed prefix and a long answer", () => {
  const [base, queue, miss, long] = traces.map(timeline);
  expect(base).toMatchObject({ total: 1500, ttft: 300 });
  expect(queue).toMatchObject({ total: 2400, ttft: 1200 });
  expect(miss.ttft).toBe(queue.ttft);
  expect(miss.intervals[3].duration).toBe(base.intervals[3].duration);
  expect(queue.intervals[4].duration).toBe(base.intervals[4].duration);
  expect(long.ttft).toBe(base.ttft);
  expect(long.total).toBe(3400);
  for (const { intervals, total } of [base, queue, miss, long]) {
    expect(intervals.at(-1)?.end).toBe(total);
    intervals.forEach(({ start, duration, end }, index) => {
      expect(end - start).toBe(duration);
      expect(start).toBe(intervals[index - 1]?.end ?? 0);
    });
  }
});

it("opens the right step from links, even if one of the parameters is missing or unknown", () => {
  expect(readSelection("?trace=queue").stage.id).toBe("queue");
  expect(readSelection("?trace=miss&step=routing").stage.id).toBe("routing");
  expect(readSelection("?trace=long&step=unknown").stage.id).toBe("decode");
  expect(readSelection("?trace=x&step=y")).toEqual(readSelection(""));
});
