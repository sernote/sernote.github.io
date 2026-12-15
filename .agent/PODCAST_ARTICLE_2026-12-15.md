# Podcast episode 2 article — 15 December 2026

## Delivery

Native Russian article: `content/v3/blog/cost-of-a-solved-task.mdx`.
Title: «Счёт растёт быстрее результата: токены, контекст и effort».
Based on Episode 2 of «300 токенов в секунду» («Токенмаксинг, „мясной прокси“ и ИИ без совести — Денис Киселёв (Deksden)»), the author's Telegram synthesis (`t.me/sergeinotevskii/697`), existing site articles (`/blog/agents-built-it-users-arrived/`, `/blog/reasoning-effort-without-cache-reset/`, `/blog/hybrid-reasoners-in-production/`) and primary technical sources verified online.

The prose distinguishes Denis Kiselyov's estimates and studio observations from published benchmark numbers and the author's operational recommendations. Raw recording timestamps are omitted because the released episode was edited.

Two responsive static React/CSS diagrams (`ExcessivenessCycleDiagram` and `HarnessFitDiagram`) are added to `components/editorial/podcast-diagrams.tsx` without new dependencies or client runtime. Release links cover all five official platforms (YouTube, public RUTUBE URL without `/private/`, VK Видео, Mave, Яндекс Музыка).

## Primary sources verified

- Full diarized studio transcript: `/Users/notevskii/.gemini/antigravity/scratch/podcast-ep02-denis-kiselev/transcript/all-diarized.txt`
- Bug Hunt Bench (Paweł Huryn): `https://github.com/phuryn/bug-hunt-bench`
- Introducing harness adapters (Hugging Face): `https://huggingface.co/blog/harness-adapters-at-scale`
- Lost in the Middle (Liu et al.): `https://arxiv.org/abs/2307.03172`
- Author's Telegram posts: `https://t.me/sergeinotevskii/697` and `https://t.me/sergeinotevskii/597`

## Integration

Prepared in a clean git worktree (`/Users/notevskii/develop/sernote-podcast-ep02`) on branch `podcast-ep02-article` from `origin/main` (`4902b2a`), preserving unrelated local edits in `/Users/notevskii/develop/sernote.github.io`. Updated `components/editorial/article-art.tsx`, `config/v3-route-manifest.json`, `config/og-images.json`, `public/og/cost-of-a-solved-task.png`, and explicit route/RSS/JSON-LD test expectations (119 route decisions, 30 keep routes, 24 RSS items, 41 JSON-LD matrix scripts).

## Validation

Full `corepack pnpm verify` and `git diff --check` run locally in `/Users/notevskii/develop/sernote-podcast-ep02`. User authorized push and merge via PR to `main`.
