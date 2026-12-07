# 05: The same application on local Kubernetes

Install Node.js 24, kind, kubectl and Helm on your Mac or **inside Ubuntu on WSL 2**. Use the same Docker engine for Compose and kind; Docker Desktop’s built-in Kubernetes is not needed.

```sh
docker info
mkdir -p .local
KIND_EXPERIMENTAL_PROVIDER=docker kind get clusters
# First time only: run this if cloud-chat-workshop is not listed.
KIND_EXPERIMENTAL_PROVIDER=docker kind create cluster --name cloud-chat-workshop --config infrastructure/kind.yaml --kubeconfig "$PWD/.local/kubeconfig" --wait 120s
docker compose build
npm run kube:deploy
```

If the cluster already exists but the local kubeconfig is missing or stale, run `KIND_EXPERIMENTAL_PROVIDER=docker kind export kubeconfig --name cloud-chat-workshop --kubeconfig "$PWD/.local/kubeconfig"`. Do not recreate the cluster just to switch lessons. The deployment script checks that the API endpoint is loopback, loads the local images, and deploys only to the workshop namespace. It does not change your global Kubernetes context. See the [kind WSL 2 guide](https://kind.sigs.k8s.io/docs/user/using-wsl2/) if you cannot reach the local ports.

Run `npm run test:kube` to test two specific backend pods, the NGINX Upgrade path and Postgres PVC history through a database-pod replacement. Tests use dedicated local port-forwards and close them afterward.

For a persistent preview:

```sh
kubectl --kubeconfig "$PWD/.local/kubeconfig" --context kind-cloud-chat-workshop -n cloud-chat-workshop port-forward --address 127.0.0.1 service/proxy 8089:8080
```

Open http://127.0.0.1:8089. Stop the port-forward with Ctrl-C. Port 8088 is the separate Compose lab. Their databases are intentionally independent.

## Teaching sequence

1. Read `infrastructure/kubernetes/rendered.yaml`: Deployments maintain pods; Services provide stable names; ConfigMaps hold configuration; Secret objects here contain **demo values only**, not production secret management.
2. Follow one request through proxy Service → NGINX pod → backend Service → a backend pod. RabbitMQ uses one subscriber queue per backend pod. PVCs outlive individual Postgres/RabbitMQ pods.
3. Explain readiness (`/api/health`, includes DB) versus process liveness (`/api/live`). Review resource requests/limits and graceful termination.
4. Read the Helm chart and its values, then render it. Helm templates/package a release; Helm is not another cluster. Learn rollout status and logs before changing replicas.

No Ingress, NodePort, LoadBalancer, cloud credentials or external cluster is used. This modest single-node lab is not a highly available production architecture. Keep PVCs when learning rollouts; deleting a namespace/release/PVC may remove lab data. Do not use this chart on a public or production cluster.
