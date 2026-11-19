# 05: The same application on local Kubernetes

Prerequisites: the workshop kind cluster, Docker images and Helm. The original setup already created the cluster; do not recreate it. `npm run kube:deploy` checks that `.local/kubeconfig` addresses loopback, lints/renders the chart, loads the two local images into kind and installs only namespace `cloud-chat-workshop`. It never uses the global kubeconfig. Build the images first with `docker --context colima compose build`.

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
