> **Revised course:** use [the v2 progression](REVISED-PROGRESSION.md). This document describes the preserved original checkpoints.

# Instructor and learner guide

## Checkout discipline

Each checkpoint is a committed, cumulative runnable snapshot. Preserve your own edits before switching. Stop the current Compose stack with `docker --context colima compose stop`, then `git switch <branch>` and `npm ci`. For branch 01 use `npm run dev`. For branches 02 onward use `docker --context colima compose up --build -d --wait --remove-orphans`. Removing orphan containers preserves named volumes; never add `-v` to a down command unless you deliberately intend to delete lab data.

`main` preserves the initial setup commit. The completed application is on `07-local-model-catchup`.

| Branch | Build/observe | Prove it |
|---|---|---|
| 01-nextjs-starter | Next.js client/server boundary; local state; Vercel architecture case study | Unit tests, production build, browser-local messages |
| 02-rabbitmq-realtime | Compose DNS/network/volume; per-backend fan-out; WebSockets; separate competing workers | Cross-backend and room-isolation integration |
| 03-postgres-history | Shared SQL history, index, named volume, transactional outbox | Recreate Postgres container without losing messages |
| 04-nginx-proxy | One origin; HTTP routing and WebSocket Upgrade | Route requests to both backends through port 8088 |
| 05-kubernetes-helm | Deployments, Services, PVCs, readiness/liveness, Helm rendering/rollouts | Two real pods, proxy and persistent data after pod replacement |
| 06-testing-ci | Node unit tests, RTL, Playwright, PR workflow | Actual local test pyramid; remote CI explicitly not run |
| 07-local-model-catchup | Bounded retrieval, local model selection, exact citations, eval-driven guards | Real local model/API/browser checks plus synthetic evals |

## Suggested teaching loop

At every step: predict what will happen, run it, trace the message, deliberately interrupt one component, inspect logs and explain recovery. Keep the business story unchanged while adding one infrastructure idea. Split the larger checkpoints into separate sessions instead of teaching RabbitMQ, SQL and Kubernetes all at once.

Questions to ask:

- Why does one tab's local state not appear in another tab?
- Why does a single shared queue fail to broadcast to all WebSocket servers?
- Why is container `localhost` different from the `postgres` service name?
- What survives a container/pod replacement, and what survives volume deletion?
- What happens between database commit and broker acknowledgement? Why does the UI deduplicate?
- Why can HTTP requests hit different backends without sticky sessions here?
- Why does a readiness check differ from liveness?
- Which tests exercise infrastructure, and which deliberately replace it with mocks?
- What can a source citation prove, and what can it not prove?

## Resource and safety boundaries

Compose alone is the normal development lab. Kubernetes is an additional local deployment, not a requirement for every lesson. Their databases are separate. Use the already-created kind cluster and explicit `.local/kubeconfig`; no global Kubernetes context is needed. Temporary test port-forwards close automatically.

Runtime images were reduced to approximately 356 MB API and 431 MB web on the tested ARM Mac. Native Ollama's optional model adds about 986 MB on the Mac. Builds and kind image copies temporarily need extra disk; check `docker --context colima system df` and `colima ssh -- df -h /var/lib/docker` first. Leave several GB free. Do not run global prune commands that could remove unrelated work. The existing VM's CPU/memory/disk settings are not changed by this project.

The application has no production authentication, room ACLs, TLS, high availability, queue retry/dead-letter policy, DB backup system or log retention. Endpoints are loopback-bound, and browser origins are restricted to local origins, but this is a teaching app rather than a secure multi-tenant product. Use test data only. Do not publish/deploy it as-is.

Cloud services are comparison notes only: SNS/SQS and MongoDB/DynamoDB are not provisioned. NGINX and Helm run locally. The GitHub workflow exists only as a file until a separately authorized future publication.
