# 06: A test pyramid, with real infrastructure

Run `npm ci`, then `PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium` once. Start Compose first. `npm run verify` runs unit, React component, production build, live API, cross-backend and Chromium end-to-end tests. `npm run test:persistence` and `npm run test:kube` are separate, disruptive tests that restart only workshop services while keeping data.

- Node unit tests: input contracts and deduplication, no infrastructure.
- React Testing Library: DOM behaviour, failure/retry, draft/room/subscription cleanup. WebSocket/fetch are explicit test doubles, not claims about RabbitMQ.
- API tests: actual validation, Unicode, body limits and local-origin checks.
- Integration: actual two backends, real broker, distinct room, both competing workers.
- Playwright: two browser tabs, persisted reload, room isolation, escaped HTML, retry and narrow-screen layout through actual NGINX.

The PR workflow is saved in `.github/workflows/pr.yml`. It runs on an ephemeral Ubuntu runner if you later publish the repo and enable Actions. It uses no production secrets and has read-only repository permission. **It has not run on GitHub; this workshop is local and unpublished.** Local equivalents are tested and recorded in VERIFICATION.md. The local Kubernetes test is not part of this PR workflow.

Do not claim coverage from file counts or passing mocks alone. A failed smoke or missing environment is a blocker for the affected claim, not a green check. Review Playwright traces/reports on a failure.
