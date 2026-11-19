# Cloud Chat Workshop

A local-first workshop built around one starter chat application. The complete application and progressive teaching branches are planned for the next call; this repository contains setup only.

## Planned progression

1. **Starter and system design:** Next.js chat UI/API boundaries, with Vercel as a system-design comparison rather than a deployment requirement.
2. **Local services:** Docker Compose, networks and persistent volumes; Postgres for chat data.
3. **Real-time messaging:** WebSockets for connected clients and RabbitMQ for asynchronous work. Compare AWS SNS/SQS only where useful; no paid cloud services required.
4. **Local deployment:** NGINX, Kubernetes and Helm, keeping the cluster and application local.
5. **Quality and CI:** Unit tests, React Testing Library and Playwright; explain GitHub Actions without publishing or enabling remote workflows yet.
6. **Local AI:** A local-model “Catch me up” summary of unread chat messages.

Use clearly named Git branches so learners can check out each completed stage. Start from `main` and choose the branch sequence during the next build session.

## Verified local setup (19 November 2026)

- Reused the existing Colima Docker runtime: Docker Engine 29.5.2, Docker CLI 29.8.1.
- Installed Docker Compose 5.5.1, kubectl 1.37.1 and kind 0.33.0 through Homebrew.
- Created the single-node `cloud-chat-workshop` kind cluster using Kubernetes 1.37.0. Its node is Ready, all system pods are Running, the API readiness check passes and the default local storage class exists.
- The Kubernetes API binds to `127.0.0.1` only. Credentials are in `.local/kubeconfig` (owner-only access, excluded from Git). The global Kubernetes configuration and existing Docker context were not changed.
- Docker and the local cluster were left running. Colima retains its existing 2-CPU, 8-GiB memory and 20-GiB disk configuration.
- Application code, dependencies and teaching branches are not built yet. No Git remote, publishing, paid service or cloud cluster is configured.

From this directory, check the environment with:

```sh
docker --context colima version
docker --context colima compose version
kubectl --kubeconfig "$PWD/.local/kubeconfig" --context kind-cloud-chat-workshop get nodes
kubectl --kubeconfig "$PWD/.local/kubeconfig" --context kind-cloud-chat-workshop get pods --all-namespaces
```

The reproducible local cluster configuration is in `infrastructure/kind.yaml`. Do not commit or share `.local/kubeconfig`.

## Continue next call

Recheck the local runtime and Kubernetes, then build and verify the starter app before progressing through the stages above. Add runnable commands and validation results with each stage. NGINX, Helm, Postgres, RabbitMQ, test tooling and a local model remain future build work.
