import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { parseManifest, validateManifest } from "@/lib/migration/manifest";

const manifest = validateManifest(
  parseManifest(JSON.parse(readFileSync("config/v3-route-manifest.json", "utf8")))
);

const keep = new Set([
  "/",
  "/about",
  "/ai-platform",
  "/ai-platform/areas/context-agent-runtime",
  "/ai-platform/areas/control-plane",
  "/ai-platform/areas/inference-plane",
  "/ai-platform/areas/operations-economics",
  "/ai-platform/areas/quality-lifecycle",
  "/ai-platform/areas/security-ownership",
  "/ai-platform/areas/strategy-boundaries",
  "/ai-platform/cases/agent-session-cache-reuse",
  "/ai-platform/components/admission",
  "/ai-platform/components/async-jobs",
  "/ai-platform/components/batching",
  "/ai-platform/components/capacity",
  "/ai-platform/components/drylay-experiment",
  "/ai-platform/components/embeddings",
  "/ai-platform/components/execution-path",
  "/ai-platform/components/incident",
  "/ai-platform/components/model-routing",
  "/ai-platform/components/model-selection",
  "/ai-platform/components/ownership",
  "/ai-platform/components/prefix-cache",
  "/ai-platform/components/retries",
  "/ai-platform/components/retrieval",
  "/ai-platform/components/rollout",
  "/ai-platform/components/speech",
  "/ai-platform/components/tool-execution",
  "/ai-platform/components/unit-economics",
  "/ai-platform/components/workload",
  "/ai-platform/map",
  "/blog",
  "/blog/agents-built-it-users-arrived",
  "/blog/cache-locality-is-a-routing-problem",
  "/blog/cost-of-a-solved-task",
  "/blog/ai-platform-before-gpu",
  "/blog/hybrid-reasoners-in-production",
  "/blog/kv-offload-economics",
  "/blog/kv-prefix-cache-handbook",
  "/blog/llm-gateway-retry-storm",
  "/blog/prefix-cache-without-token-price",
  "/blog/reasoning-effort-without-cache-reset",
  "/blog/roles-in-llm-prompts",
  "/blog/simulate-ai-platform-before-prod",
  "/blog/sticky-sessions-vs-prefix-routing",
  "/blog/what-cache-router-knows",
  "/blog/workload-shape-over-model-name",
  "/materials",
  "/projects/audit-prompt-caching",
  "/projects/drylay",
  "/projects/kv-handbook",
  "/talks/bitrix24-ai-platform-podcast",
  "/talks/choosing-ai-model-bitrix24",
  "/talks/every-token-counts",
  "/talks/llm-selection-ural-digital-weekend",
  "/talks/maas-vs-self-hosted"
]);

const aliases = new Map<string, string>([
  ["/contact", "/about"],
  ["/handbook", "/ai-platform"],
  ["/handbook/caching/prefix-cache", "/ai-platform/components/prefix-cache"],
  ["/handbook/inference/embeddings-serving", "/ai-platform/components/embeddings"],
  ["/handbook/inference/inference-runtime", "/ai-platform/areas/inference-plane"],
  ["/handbook/inference/stt-serving", "/ai-platform/components/speech"],
  ["/handbook/manifesto", "/ai-platform"],
  ["/handbook/maturity-model", "/ai-platform/components/ownership"],
  ["/handbook/platform-map", "/ai-platform/map"],
  ["/handbook/start-here", "/ai-platform/areas/strategy-boundaries"],
  ["/handbook/strategy/maas-vs-self-hosted", "/ai-platform/components/execution-path"],
  ["/projects", "/materials"],
  ["/talks", "/materials"],
  ["/tools", "/materials"],
  ["/tools/prefix-cache-auditor", "/projects/audit-prompt-caching"],
  ["/work", "/materials"],
  ["/writing", "/blog"],
  ["/ru", "/"],
  ["/ru/about", "/about"],
  ["/ru/contact", "/about"],
  ["/ru/handbook", "/ai-platform"],
  ["/ru/handbook/caching/prefix-cache", "/ai-platform/components/prefix-cache"],
  ["/ru/handbook/inference/embeddings-serving", "/ai-platform/components/embeddings"],
  ["/ru/handbook/inference/inference-runtime", "/ai-platform/areas/inference-plane"],
  ["/ru/handbook/inference/stt-serving", "/ai-platform/components/speech"],
  ["/ru/handbook/manifesto", "/ai-platform"],
  ["/ru/handbook/maturity-model", "/ai-platform/components/ownership"],
  ["/ru/handbook/platform-map", "/ai-platform/map"],
  ["/ru/handbook/start-here", "/ai-platform/areas/strategy-boundaries"],
  ["/ru/handbook/strategy/maas-vs-self-hosted", "/ai-platform/components/execution-path"],
  ["/ru/projects", "/materials"],
  ["/ru/talks", "/materials"],
  ["/ru/tools", "/materials"],
  ["/ru/tools/prefix-cache-auditor", "/projects/audit-prompt-caching"],
  ["/ru/writing", "/blog"]
]);

describe("v3.1 route decision set", () => {
  it("contains exactly 145 non-service route decisions", () => {
    expect(manifest).toHaveLength(145);
    expect(new Set(manifest.map((record) => record.source)).size).toBe(145);
  });

  it("matches the accepted keep and direct-alias sets", () => {
    const actualKeeps = new Set(
      manifest.filter((record) => record.behavior === "keep").map((record) => record.source)
    );
    const actualAliases = new Map(
      manifest
        .filter((record) => record.behavior === "static-alias")
        .map((record) => [record.source, record.destination as string])
    );
    expect(actualKeeps).toEqual(keep);
    expect(actualAliases).toEqual(aliases);
  });

  it("contains exactly 54 explicit archives with direct keep targets", () => {
    const archives = manifest.filter((record) => record.behavior === "archive");
    expect(archives).toHaveLength(54);
    for (const record of archives) {
      expect(record.destination).toBeNull();
      expect(record.archivedAt).toBe("2026-08-02");
      expect(record.archiveTarget).not.toBe(record.source);
      expect(keep.has(record.archiveTarget)).toBe(true);
    }
  });
});
