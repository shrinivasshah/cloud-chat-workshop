# Verification log

## Mac / WSL 2 setup revision (7 December 2026)

- Compose configuration validated on all infrastructure checkpoints; both Docker-free starter checkpoints passed their unit and live protocol tests.
- On Apple Silicon with Colima, a fresh disposable Compose stack passed HTTP health, API and Chromium tests, cross-backend WebSocket fan-out, competing RabbitMQ workers, and PostgreSQL durability after replacing its container. The NGINX image ran without any VM shared-file mount.
- The optional AI API smoke and Chromium citation check passed with native loopback Ollama. The official container image provides ARM64 and AMD64 builds, but the image pull exceeded the available space in the existing Colima VM. The optional container profile was validated as configuration only; use the documented native workaround on a small Colima disk.
- Helm template and lint passed. Kubernetes deployment was not repeated for this setup revision. WSL 2 steps were checked against official Docker and kind documentation; no live Windows/WSL machine was available. The Mac demo stack was stopped afterward.


## v2 revision: two-person first + actual shadcn/ui (19 November 2026)

Completed on the same Apple M3 Mac. The default checkout is `v2/08-local-model-catchup`; the active Compose preview is **http://127.0.0.1:8088/?room=workshop-demo**. All original refs were compared against their saved SHA values and are unchanged, including `main` and `07-local-model-catchup` (`8bc8ead`). The original web image is also retained as `cloud-chat-web:original-v1` without duplicating its layers.

### What actually ran

- Every new v2 checkpoint: Node unit tests, Next.js production build and Git whitespace validation. Stages 03–08 also passed Compose configuration validation. The infrastructure stage source comes from the preserved original checkpoints; separate fresh Docker runtime builds were **not** repeated for every intermediate stage.
- `v2/01-two-person`: checked out the committed branch, ran a clean `npm ci`, protocol checks and production build, then ran real independent Chromium contexts. Ada and Ben exchanged messages in both directions; a duplicate third seat was rejected; after Ada disconnected, another tab reclaimed her seat and recovered in-memory history. Mobile width passed. The server additionally rejected an unknown identity and an unrelated browser origin, rejected NUL, preserved Unicode, and assigned the author from the admitted connection even when a payload tried to impersonate someone else.
- `v2/02-group-chat`: repeated clean checkout/install/build and protocol checks. Three independent browsers joined as Ada, Ben and Charlie; all three sent messages, each delivered once to every participant. Presence showed three participants. No RabbitMQ or database was needed for either starter test.
- Final shadcn frontend: actual generated CLI 4.23.0 primitives, 5 RTL tests, production Next build, and one web-only Docker image build. No duplicate API builds or unrelated cleanup. The live 8088 app was upgraded and checked for its expected heading and healthy PostgreSQL/outbox API.
- Final aggregate `npm run verify` after a clean `npm ci`: 13 Node tests, 5 RTL tests, production build, 4 live API tests, cross-backend fan-out/room isolation/competing-worker tests, and 4 Chromium UI tests. The added test uses three independent browsers across both backend replicas. Existing reload/history, escaping, mobile and failed-send/draft/retry coverage passed.
- The default final browser run intentionally skips the two branch-specific starter cases and the optional model case. The starter cases passed on their actual branches as described above. `npm run test:e2e:model` separately passed against the live 8088 app and actual native Qwen model, including source-link navigation.
- `npm run test:persistence`: workshop Postgres container recreation and both API restarts preserved the same message ID/text via its named volume.
- `npm run kube:deploy` and `npm run test:kube`: updated only the existing project-local kind cluster; Helm lint/render, explicit loopback kubeconfig guard, image load, rollouts and server dry-run passed. Two distinct backend pods, proxied WebSockets, competing workers and Postgres pod replacement/PVC history passed. No global Kubernetes context was used. Temporary port-forwards closed.
- Pair, three-person and final screenshots were inspected. No horizontal clipping in the tested desktop/mobile layouts. Temporary host preview/test listeners on 3200, 4201 and 4202 were closed, and the repository returned to the final v2 branch.

### Findings and limits

Two initial browser assertions were corrected: an error selector collided with Next.js's route announcer, and a repeated test reused an old in-memory message string. The final tests use the chat region and unique message text, and passed again from clean branch checkouts. Neither was hidden or counted as a pass before correction.

The first lesson's two-seat limit is enforced by its real server, not by a browser-only state switch. It is still not authentication: anyone local can claim a free named seat. The next lesson allows distinct names with a 32-active-connection lab guard. The distributed RabbitMQ lesson intentionally drops process-local seat/presence semantics rather than pretending they are a global identity service. No production auth or room ACLs were added.

No new model training or quality claim is made by the UI change. The previous synthetic model evaluation and its imperfect-relevance caveat still apply. GitHub-hosted CI remains **unrun**, and nothing was published or deployed to AWS/Vercel. The Docker data disk had about **2.6 GiB free** at the final check; future builds should still check storage. No security settings, VM resources, unrelated images/volumes or global context were changed.

## Preserved original checkpoint verification

The entries below describe the unchanged original 01–07 branches, not the revised numbering.

## 01-nextjs-starter (19 November 2026, Apple M3 / Node 24)

Passed: 3 Node unit tests; Next.js production build; HTTP smoke against the production server, then stopped the smoke server. Browser interaction is not tested at this checkpoint and is added later.

## 02-rabbitmq-realtime

Passed: unit tests (3), Compose config validation, both production container builds and all services healthy. Integration sent a message to backend-a and received it once on both backend-a and backend-b WebSockets while another room received nothing. Eight jobs were processed across both competing workers with unique IDs. Invalid input returned 400. Next.js API rewrite reached backend-a. No durable chat history yet.

## 03-postgres-history

Passed against the final reviewed code: 4 unit tests; production container builds; cross-backend/room-isolation/competing-worker integration; and database-container recreation plus both backend restarts, preserving message IDs/text through the named volume. Added transactional outbox, strict string/NUL/body validation, UTF-8-safe body decoding, graceful shutdown and requeue on transient worker failures. Recovery is a bounded 100-message snapshot, not unlimited replay or exactly-once transport.

## 04-nginx-proxy

Passed: Compose config; `nginx -t`; complete messaging and competing-worker tests through port 8088; HTTP health requests reached both backend IDs; proxied Next.js page returned the workshop heading. Prior direct-backend tests establish cross-process fan-out; proxy tests establish the actual Upgrade path. No TLS/public exposure configured.

## 05-kubernetes-helm

Passed: Helm 4.3 lint/render; explicit loopback kubeconfig guard; local kind image loading; Helm release readiness; rollout status and server-side dry-run validation. Real tests addressed two distinct ready backend pods and then the NGINX Service, confirming fan-out, room isolation and competing workers in both paths. Postgres pod replacement retained the message through its PVC. Temporary port-forwards were stopped. Compose and Kubernetes use separate data stores; no external cluster/global kubeconfig was used.

## 06-testing-ci

Passed: 4 Node unit tests, 4 React Testing Library tests, 4 live API validation tests, real cross-backend/competing-worker integration and 3 Chromium end-to-end tests (two tabs, reload history, room isolation, HTML escaping, retry and mobile width). Production web image builds successfully. The GitHub Actions PR workflow is saved but **not run remotely**.

The broader test run caught transient RabbitMQ publish failures after the existing 20-GiB Docker VM briefly exhausted disk during image builds. Postgres/outbox retained the messages. Removed only identified, regenerable caches created by this workshop, restarted its broker and verified delivery recovery. Unrelated images/volumes were preserved. Split API dependencies from Next.js and switched the web runtime to standalone output to reduce runtime storage. Tests also exposed a proxy startup/DNS readiness gap; explicit web/proxy health checks now gate startup. Tests were rerun after these fixes, not merely marked passed from an earlier build.

## 07-local-model-catchup and final verification

Passed against the completed application on 19 November 2026:

- 13 Node unit tests, including bounded retrieval, exact-quote/citation validation, unknown references, missing/invalid output, cancellation/timeout, external-endpoint rejection, redirect blocking and commitment retention.
- 5 React Testing Library tests, including cited catch-up rendering and clearing on room changes.
- Next.js production build and lean Docker runtime builds.
- 4 live API tests: malformed/types/NUL input, byte limit, Unicode and unrelated browser origins.
- Real two-backend fan-out, room isolation and two competing workers.
- PostgreSQL container recreation and both backend restarts, preserving message identity/text through the named volume.
- 3 Chromium chat/UI tests. The ordinary browser run deliberately skips the model-specific case; that case was then run separately and passed with the actual native Qwen model.
- Real local-model API smoke through Compose/NGINX, with a separate room excluded and exact room-scoped citations; empty selection bypasses the model.
- Updated Helm lint/render, local kind image loading, rollout and server dry-run validation; two distinct Kubernetes backend pods, NGINX Upgrade and competing workers; Postgres pod replacement preserving PVC history.
- The real model/API smoke also passed through the Kubernetes NGINX Service. All temporary Kubernetes test port-forwards were closed.
- Final `npm run verify`, persistence and real-model browser checks all passed. Git whitespace and JSON artifact checks passed. The completed browser screenshot was inspected for layout/clipping.

### Model evaluation honesty

Two real local-model synthetic fixture runs are recorded in `evaluation/latest-local-report.json`. Exact-quote and citation-membership checks passed. On the explicit-commitments fixture, raw model term coverage was 0.4; retaining explicit source markers raised the final quoted output's term coverage to 1.0. On the instruction-in-data fixture, the model still selected the instruction text as a quoted highlight; it was not executed or classified as a decision. This is a known relevance failure, not a prompt-injection-robustness success. The earlier paraphrase baseline invented an assignee and is retained as a failed experiment. No training or fine-tuning occurred, and these fixtures do not establish general model quality.

### Not run / remaining boundaries

GitHub-hosted CI was not run because nothing was published. No AWS, Vercel, SNS/SQS, MongoDB or DynamoDB service was provisioned. This is an unauthenticated local educational app, not production-hardened software. No real private conversation data was used for evals. The initial 20-GiB Docker data disk has about 2.7 GiB free after final tests; future builds should check storage and avoid global/unrelated cleanup. Runtime images are about 356 MB API / 431 MB web. Existing Colima resource settings, unrelated images/volumes, global Docker context and global Kubernetes configuration were preserved.
