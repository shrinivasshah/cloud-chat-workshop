# Verification log

## 01-nextjs-starter (19 November 2026, Apple M3 / Node 24)

Passed: 3 Node unit tests; Next.js production build; HTTP smoke against the production server, then stopped the smoke server. Browser interaction is not tested at this checkpoint and is added later.

## 02-rabbitmq-realtime

Passed: unit tests (3), Compose config validation, both production container builds and all services healthy. Integration sent a message to backend-a and received it once on both backend-a and backend-b WebSockets while another room received nothing. Eight jobs were processed across both competing workers with unique IDs. Invalid input returned 400. Next.js API rewrite reached backend-a. No durable chat history yet.
