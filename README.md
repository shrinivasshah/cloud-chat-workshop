# Cloud Chat Workshop · revised progression

**Default branch: `course`, the completed application.** The exact final teaching checkpoint is `v2/08-local-model-catchup`. Start with exactly two people, add a third, then add infrastructure. The entire UI uses real generated shadcn/ui components.

Follow [the one-time setup for Mac or WSL 2](docs/SETUP.md).

```sh
cd ~/cloud-chat-workshop
docker compose up --build -d --wait --remove-orphans
```

Open **http://127.0.0.1:8088**. Try three tabs and follow messages across backend replicas.

## Start from the two-person lesson

```sh
git switch v2/01-two-person
npm ci
npm run dev
```

Open http://127.0.0.1:3200 in two tabs. Join as Ada in one and Ben in the other. See the progression guide before switching a running stack.

## Recommended branches

- `v2/01-two-person`: Two people, one conversation
- `v2/02-group-chat`: Add a third person
- `v2/03-rabbitmq-realtime`: Distribute with RabbitMQ
- `v2/04-postgres-history`: Persist the conversation
- `v2/05-nginx-proxy`: One origin with NGINX
- `v2/06-kubernetes-helm`: Local Kubernetes + Helm
- `v2/07-testing-ci`: Prove every layer
- `v2/08-local-model-catchup`: Local model catch-up

[Mac and WSL 2 setup](docs/SETUP.md) · [Exact checkout, run and test commands](docs/REVISED-PROGRESSION.md) · [shadcn/ui provenance](docs/UI-PROVENANCE.md)

Stop the current dev process or this project’s Compose stack before switching. Run `npm ci` when a lesson needs host Node.js (lessons 01–02 and tests). Never delete volumes merely to switch lessons. The eight `v2/…` checkpoint branches are included in this private GitHub repository. The original `main` and `01-…` through `07-…` branches remain unchanged on the original Mac checkout and are not uploaded.

## Boundaries

Local unauthenticated teaching app, not a public product. Use test data. Private GitHub source hosting only. No public publishing, hosted application, AWS provisioning or paid service. Keep ports on loopback. Do not change the global Kubernetes context. The original topic documents retain their 01–07 numbering; v2 adds a separate group-chat step before RabbitMQ.

## Complete app and verification

Open **http://127.0.0.1:8088/?room=workshop-demo**. `npm run seed:demo` adds the synthetic lesson conversation. Optional catch-up uses [local Ollama](docs/07-local-model.md) and shows exact citations, not unchecked paraphrases. Selection relevance remains imperfect.

```sh
npm run verify
npm run test:persistence
npm run evaluate:model
npm run test:e2e:model
npm run kube:deploy
npm run test:kube
```

See [VERIFICATION.md](VERIFICATION.md) for actual runs, caveats and the saved, not remotely executed, GitHub workflow. Kubernetes is optional and uses the project-local kubeconfig. Compose and Kubernetes data are separate.
