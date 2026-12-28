import Image from "next/image";

const plates: Record<string, [file: string, topic: string]> = {
  "llm-gateway-retry-storm": ["retries", "LLM-шлюз"],
  "cost-of-a-solved-task": ["cost", "AI-агенты"],
  "prefix-cache-without-token-price": ["prefixes", "Префиксный кэш"],
  "simulate-ai-platform-before-prod": ["simulation", "drylay"],
  "reasoning-effort-without-cache-reset": ["effort", "Рассуждения"],
  "agents-built-it-users-arrived": ["agents", "AI-агенты"],
  "cache-locality-is-a-routing-problem": ["routing", "Маршрутизация"],
  "kv-offload-economics": ["memory", "KV-кэш"],
  "hybrid-reasoners-in-production": ["reasoning", "Инференс"],
  "sticky-sessions-vs-prefix-routing": ["sessions", "Маршрутизация"],
  "what-cache-router-knows": ["radar", "Кэш"],
  "workload-shape-over-model-name": ["load", "Нагрузка"],
  "ai-platform-before-gpu": ["platform", "AI Platform"],
  "roles-in-llm-prompts": ["prompts", "Промпты"],
  "effective-cost-habr": ["cost", "Экономика"],
  "prefix-cache": ["memory", "KV-кэш"],
  "inference-plane": ["platform", "Инференс"],
  "agent-session-cache-reuse": ["sessions", "Агенты"],
  "audit-prompt-caching": ["radar", "Инструменты"],
  "kv-prefix-cache-handbook": ["memory", "KV-кэш"],
  "kv-handbook": ["prefixes", "Справочник"]
};

export function ArticleArt({ id, showTopic = false }: { id: string; showTopic?: boolean }) {
  const [file, topic] = plates[id] ?? ["agents", "AI Platform"];
  return (
    <div className="article-art">
      <Image src={`/media/atlas/${file}.avif`} alt="" width={960} height={480} />
      {showTopic ? <span>{topic}</span> : null}
    </div>
  );
}
