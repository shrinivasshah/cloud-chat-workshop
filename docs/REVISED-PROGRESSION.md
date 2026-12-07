# Recommended progression: v2

This revision starts with a real, deliberately small two-person conversation, not a tab-local mock. The original seven checkpoint branch refs remain unchanged locally on the original Mac. The private GitHub repository contains `course` plus the eight `v2/…` refs only. Eight new, cumulative snapshots add one teaching idea at a time, with actual shadcn/ui throughout.

## Exact checkout and run commands

First follow [setup for Mac or WSL 2](SETUP.md). Run WSL commands from Ubuntu, not PowerShell.

Before changing branches, stop the current host dev process with Ctrl-C and preserve any edits. If running a Compose checkpoint, stop only this project's services:

```sh
cd ~/cloud-chat-workshop
docker compose stop
```

Never remove named volumes to switch lessons. Do not run global Docker prune. On the original Mac, `main` is the preserved initial setup, not the app. The GitHub default branch is `course`.

### 1. Two people, one conversation

```sh
git switch v2/01-two-person
npm ci
npm run dev
```

Open **http://127.0.0.1:3200** in two independent tabs. Join as Ada in one and Ben in the other. Send in both directions. `npm run dev` starts Next.js on 3200 and a tiny loopback-only WebSocket server on 4201. No Docker, database, broker or model is needed.

The server owns two distinct seats, rejects an unknown third identity and rejects a second active connection for a claimed seat. It assigns the author from the admitted connection, not the message payload. This is a capacity/identity demonstration, **not authentication**: anyone on the local machine can claim a free named seat. Closing a tab releases its seat; a crashed connection is eventually removed by heartbeat. Use **Retry connection** after a disconnect. Only 100 messages live in memory; restarting the server clears them. Refresh can recover history only while the same server is running.

```sh
npm test
npm run test:simple
npm run build
WORKSHOP_SIMPLE=pair BASE_URL=http://127.0.0.1:3200 npm run test:progression -- --grep two-person
```

### 2. Add a third person before adding infrastructure

Stop the dev process, then:

```sh
git switch v2/02-group-chat
npm ci
npm run dev
```

Use the same 3200 URL in three tabs, joining as Ada, Ben and Charlie. Names must be distinct per active connection. Presence now shows all participants. The local demo has a 32-connection guard, not unlimited capacity. Still one process and in-memory history.

```sh
npm run test:simple
WORKSHOP_SIMPLE=group BASE_URL=http://127.0.0.1:3200 npm run test:progression -- --grep 'later checkpoint'
```

### 3. Distribute the group conversation

```sh
git switch v2/03-rabbitmq-realtime
docker compose up --build -d --wait --remove-orphans
```

Open **http://127.0.0.1:3100**. Three or more tabs can choose display names and rooms. These are no longer exclusive seats: presence/seat ownership was process-local in the simple lesson; this distributed lesson deliberately does **not** pretend that one backend's connection count is a global identity registry. Each backend gets its own RabbitMQ fan-out subscriber. Jobs use a distinct shared competing-consumer queue.

To run the optional integration check: `npm ci && npm run test:integration`.

### 4–8. Add one layer

Stop Compose before each checkout. Then use the branch command below followed by the same `docker compose up --build -d --wait --remove-orphans` command. Branches 05–08 use **http://127.0.0.1:8088**; branch 04 still uses 3100.

```sh
git switch v2/04-postgres-history    # Named volume, room history, transaction + outbox
git switch v2/05-nginx-proxy        # One origin, HTTP and WebSocket routing
git switch v2/06-kubernetes-helm    # Optional local cluster + Helm, not hosted cloud
git switch v2/07-testing-ci         # Unit, RTL, API, browser tests; saved PR workflow
git switch v2/08-local-model-catchup # Bounded room retrieval, exact citations and evals
```

These lines are alternatives, not a script to run all five checkouts in succession. Optional checks on the final branch:

```sh
npm ci
npm run seed:demo
npm run verify
npm run test:persistence
npm run test:e2e:model # Optional: configure Ollama first (see Day 5 lab)
```

Final demo: **http://127.0.0.1:8088/?room=workshop-demo**. `npm run kube:deploy` uses only `.local/kubeconfig` and the explicit local kind context; no global context change. The database in kind is separate from Compose. The original lesson documents retain their original 01–07 topic numbers, which are one less than v2 for infrastructure stages.

## Browser test setup

```sh
# macOS
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium
# Ubuntu on WSL 2 (also installs Linux browser dependencies)
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install --with-deps chromium
```

The pair/group progression tests run real network connections in three independent Chromium contexts, not mocked browser storage. Run them against their matching checked-out branch. The final suite separately tests three people on two different backend replicas. The small server protocol tests use temporary port 4202 and stop their own process.

## Fallback and resources

In the original Mac checkout only, `git switch 07-local-model-catchup` returns to the unchanged original final code. Original refs are not included in the private GitHub upload. Other original `01-…` through `06-…` refs also remain intact. Runtime data is not versioned in Git; branch checkout does not reset it.

Run `docker system df` before builds if disk space is low. Build just the changed service when appropriate: `docker compose up --build -d --wait --no-deps web`, then ensure the proxy is healthy. Do not delete unrelated images or volumes. Private GitHub source hosting is authorized; no paid services, public publishing, application cloud provisioning, global context changes or security setting changes are part of this workshop.
