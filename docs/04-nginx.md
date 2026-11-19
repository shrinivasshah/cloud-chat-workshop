# 04: One origin, multiple backend processes

Run `docker --context colima compose up --build -d --wait`, then open http://127.0.0.1:8088. NGINX proxies `/` to Next.js, `/api/` to two backends and `/ws` with the HTTP Upgrade headers preserved. WebSockets stay on the chosen backend; future HTTP requests may go to either one. RabbitMQ fan-out and shared Postgres make sticky sessions unnecessary for this design.

Inspect `X-Backend-Id` using repeated `curl -i http://127.0.0.1:8088/api/health`. Inspect WebSocket frames in browser developer tools. `docker compose exec proxy nginx -t` validates configuration. Docker DNS resolves service names; NGINX's `resolve` and shared zones refresh addresses when backend containers are recreated.

The proxy is plain HTTP, loopback-only and deliberately has no production authentication/TLS. Discuss TLS termination, identity, room authorization, rate limits, upload limits and idle timeouts before any production deployment. No public deployment is part of this workshop.
