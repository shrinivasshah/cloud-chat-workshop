# 07: Local “Catch me up”, retrieval and evaluation

## Run

Use native Ollama on Colima if your VM disk is small. The normal chat and other lessons do not need the model container.

Normal chat needs no AI install. The optional Compose profile runs Ollama in a container on Mac and WSL 2, without publishing an Ollama port.

```sh
docker compose --profile ai up -d --wait ollama
docker compose --profile ai exec ollama ollama pull qwen2.5:1.5b
docker compose --profile ai up --build -d --wait
```

Open http://127.0.0.1:8088/?room=workshop-demo, send several demo messages and click **Catch me up**. Source links jump to the original messages. The first download is roughly 4–4.5 GB for the image and model together (depending on CPU), and the files take more space after unpacking; the named volume retains the model. This path uses CPU and can be slower than native Ollama on Apple Silicon. Stop with `docker compose --profile ai stop`.

On Mac with Colima, the lighter option is native Ollama: start Ollama locally, run `ollama pull qwen2.5:1.5b` in the Mac terminal, and set `OLLAMA_URL=http://host.lima.internal:11434` in the repo’s local `.env`, then run normal Compose without the profile. Docker Desktop can use `http://host.docker.internal:11434` only if native Ollama is reachable through it; prefer the profile rather than changing listener settings. The Kubernetes lesson covers chat; use Compose for the portable AI lab.

With Node.js 24 and `npm ci`, `npm run seed:demo` adds a sample room. `npm run test:model` and `npm run test:e2e:model` exercise the live model via the app. The standalone `npm run evaluate:model` is for a native loopback Ollama and writes an evaluation report.

Model used here: Qwen2.5 1.5B, Q4_K_M, approximately 986 MB, Ollama ID prefix `65ec06548149`. Official model page and license: https://ollama.com/library/qwen2.5:1.5b and https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct/blob/main/LICENSE. The native service can use the Mac GPU; model keep-alive is one minute to release idle model memory.

## The actual pipeline

1. Query **only the requested room**, newest 100 messages. Optional `after` accepts a UTC ISO timestamp; this is not a durable unread cursor.
2. Select up to 20 recent messages by default (API maximum 40), with a 6,000-byte JSON source budget. Return selection/omission counts. This is bounded retrieval, not full-room recall.
3. Send that data to the **local** model. The model chooses up to eight relevant source references using a JSON schema. External endpoints and HTTP redirects are rejected. The adapter does not expose tools.
4. Validate every selected reference against this exact source set. Reject malformed, empty, duplicate or foreign references. On missing model, timeout or invalid output, show an error, not a fabricated fallback.
5. Preserve explicit source markers such as `Decision:`, `I will`, `Action:` and open questions even when the small model omits them. Render **exact source excerpts**, author labels and citations. The model is not allowed to invent a paraphrase, assignee or date. Unmarked/ambiguous messages remain highlights; the rules are deliberately conservative, not a language-understanding oracle.

There is one in-flight model call per backend, not a global lock across replicas. Cancelling/changing rooms aborts the browser request and the server's local-model request. Summaries are displayed only in their matching room.

## What the evaluation taught us

The initial free-form paraphrase experiment invented an assignee from “who will review the deployment?” and repeated content in the wrong categories. Its synthetic result is retained in `evaluation/paraphrase-baseline-report.json`, not presented as a success.

The revised method guarantees quote/citation membership mechanically and retains explicit commitments with rules. The small model can still omit useful unmarked messages or select irrelevant/instruction-like text as a quoted highlight. The report separates raw model term coverage from the final guarded output, and records instruction-excerpt selection. Passing the citation/quote checks does **not** establish prompt-injection robustness, semantic completeness or general production quality. These are two synthetic fixtures, not a representative benchmark. Nothing was trained or fine-tuned.

The current lab has no authentication or room permissions. Room-scoped retrieval prevents accidental cross-room queries in this route; it is **not privacy/access control**. Use only demo/non-sensitive content and keep the stack local.

## Retrieval versus fine-tuning

Use retrieval for changing room facts: the conversation itself is the evidence, citations stay inspectable, and new messages require no training. Start with SQL room/time filtering before adding embeddings. Add keyword/semantic retrieval only when measured misses justify it, with room authorization applied **before** ranking.

Fine-tuning can target stable formatting/style or task behaviour after you have licensed, reviewed examples and a held-out evaluation set. It is not a substitute for current facts, access control or source citations. This project performs no fine-tuning and does not reuse chat messages for training. A sensible next experiment compares source-selection recall, irrelevant selections, quote fidelity, latency and memory across models on unseen fixtures rather than merely making the prompt longer.
