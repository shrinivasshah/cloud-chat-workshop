# Verification log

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
