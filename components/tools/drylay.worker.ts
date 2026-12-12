import { comparePrefixes } from "@/lib/experiments/drylay-engine";
import type { DrylayInputs, LabMessage } from "@/lib/experiments/drylay";

function send(message: LabMessage) {
  self.postMessage(message);
}

self.onmessage = (event: MessageEvent<DrylayInputs>) => {
  const comparison = comparePrefixes(event.data, (completed) => send({ type: "progress", completed }));
  send({ type: "result", comparison });
};
