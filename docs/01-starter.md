# 01: Next.js starter and system-design framing

Run `npm ci`, `npm run dev`, then open http://127.0.0.1:3100. Send messages and change rooms. This checkpoint deliberately stores messages only in React state; another tab is independent and refresh clears them.

Checks: `npm test` and `npm run build`. UI and validation share the small `@workshop/core` package.

## Trace the request

Browser → Next.js page and client component → local state. A server component provides the page shell; the interactive component owns input and rendering. Later branches add an API, broker and database without changing the user story.

## Vercel as an architecture case study

Compare a managed Next.js deployment with this local long-running stack. Discuss static assets/CDN, server rendering, request-scoped functions, caching, environment variables and observability. A persistent WebSocket backend and a RabbitMQ consumer need a suitable long-running service rather than assuming any request-scoped function keeps connections forever. These are architecture discussion notes, not a claim that we deployed or benchmarked Vercel.

Official references: https://nextjs.org/docs/app and https://vercel.com/docs/functions. Check current hosting limits when actually choosing a production platform. This workshop performs no hosted deployment.
