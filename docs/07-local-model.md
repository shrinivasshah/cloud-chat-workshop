# 07: Local “Catch me up”, retrieval and evaluation

## Run

The normal chat works without AI. For this optional lab, install/run Ollama locally and run `ollama pull qwen2.5:1.5b`. On this Mac, the existing native Ollama service remains bound to loopback and Colima containers reach it at `http://host.lima.internal:11434`. No listener/security setting was changed. `OLLAMA_URL` and `OLLAMA_MODEL` can override the local endpoint/model. Docker Desktop users may need `http://host.docker.internal:11434`; never expose Ollama publicly to work around connectivity.

Start Compose, run `npm run seed:demo`, then open http://127.0.0.1:8088/?room=workshop-demo and click **Catch me up**. Source links jump to the original messages; expandable excerpts work even if a browser missed a live event. `npm run test:model` tests the actual local model through the API. `npm run test:e2e:model` tests the real button/citations in Chromium. `npm run evaluate:model` runs two synthetic fixtures directly against local Ollama and writes `evaluation/latest-local-report.json`.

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
