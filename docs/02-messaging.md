# 02: Fan-out is not competing consumption

Run `npm ci`, then `docker --context colima compose up --build -d --wait`. Open http://127.0.0.1:3100. Open two tabs using `?backend=4101` and `?backend=4102`; their WebSocket subscriptions attach to different servers while HTTP sends use the Next.js API rewrite. Run `npm run test:integration` for deterministic cross-backend checks.

## Two distinct patterns

Chat POST → backend → durable `workshop.events` fanout exchange → one **exclusive server-named queue per backend process** → that process's matching WebSocket clients. Never put both backend consumers on a single queue: doing so would split chat events and strand half the connected clients. Even the sending backend broadcasts only from its broker subscription. The browser merges by stable message ID so its HTTP acknowledgement and live event do not duplicate a message.

Demo jobs → durable **single shared `workshop.jobs` queue** → worker-a OR worker-b. `prefetch(1)` and manual acknowledgement after processing demonstrate competing consumers. This is at-least-once delivery, not an exactly-once claim. A process crash after a side effect but before acknowledgement can repeat work; real handlers need idempotency and retry/dead-letter policies.

Each backend becomes ready after its queue is bound and consuming. A `joined` WebSocket frame precedes history fetching. Disconnection triggers browser resubscription; a broken broker connection exits the process so Compose can restart it.

## Docker lesson

Inside the Compose `chat` network, the broker hostname is `rabbitmq`, not localhost. Each container has its own localhost. The named `rabbit-data` volume survives container recreation. Inspect with `docker compose config`, `docker compose ps`, `docker compose logs worker-a worker-b`. Broker UI: http://127.0.0.1:15680, local demo credentials `workshop` / `workshop-local`.

At this checkpoint chat history is bounded per-process memory and disappears on restart. Offline subscribers miss fanout events. The next branch adds database-backed recovery. These local unauthenticated ports are deliberately bound only to loopback. Do not deploy this demo publicly.
