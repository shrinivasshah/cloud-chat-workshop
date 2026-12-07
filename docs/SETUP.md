# Local setup: Mac and Windows (WSL 2)

Pick your platform once. The lesson commands are the same after that.

| Platform | One-time setup |
| --- | --- |
| macOS | Keep [Colima](https://colima.run/docs/installation/) or use Docker Desktop. With Colima, start it with `colima start`. If you also use other Docker engines, run `export DOCKER_CONTEXT=colima` in this workshop terminal only. |
| Windows | Use [Docker Desktop with the WSL 2 backend](https://docs.docker.com/desktop/features/wsl). Enable **Settings → Resources → WSL Integration** for your Ubuntu distro. From then on use Ubuntu, including Git and Node commands. Clone under your WSL home folder (for example `~/cloud-chat-workshop`), not `/mnt/c`. |

Git and access to the private repo are required to clone. Install Node.js **24 LTS** for lessons 01–02 and for tests. The containerized chat in lessons 03–08 does **not** need host Node, RabbitMQ, Postgres, NGINX, Kubernetes or Ollama.

## Start the right lesson

**Lessons 01–02:** no Docker needed.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3200. Stop with Ctrl+C before switching branches.

**Lessons 03–08 and the `course` branch:** use a recent Docker Compose plugin.

```sh
docker info
docker compose version
docker compose up --build -d --wait --remove-orphans
```

Open http://127.0.0.1:3100 on lessons 03–04, or http://127.0.0.1:8088 on lessons 05–08 and `course`. On WSL, use that address in your Windows browser.

Stop the stack before switching branches: `docker compose stop`. If you started the optional AI profile, use `docker compose --profile ai stop` while still on that checkpoint instead. Do not use `down -v` to switch lessons; it deletes the lab's saved data. First build needs internet; no cloud account is needed.

If `docker info` fails, start Colima or Docker Desktop, check `docker context ls`, and on Windows make sure Ubuntu is WSL 2 and integration is on for that distro. If a port is already taken, stop the conflicting local service first. The project deliberately publishes demo ports only on loopback.

[Branch-by-branch walkthrough](REVISED-PROGRESSION.md) · [Optional Kubernetes lab](05-kubernetes.md) · [Optional local AI lab](07-local-model.md)
