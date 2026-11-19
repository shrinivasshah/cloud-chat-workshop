# Next.js starter: real chat first

Three or more distinct local names. Run `npm ci`, `npm run dev`, and open http://127.0.0.1:3200. Messages travel over a real loopback WebSocket server on 4201. The server holds the newest 100 messages in memory, not browser-local state. It clears on restart.

Trace: browser → WebSocket server → each admitted browser. Next.js renders the page and client UI. Read [the revised guide](REVISED-PROGRESSION.md) for capacity, reconnect and test instructions.

## Vercel as an architecture case study

Compare a managed Next.js deployment with this local long-running stack. Discuss static assets/CDN, server rendering, request-scoped functions, caching, environment variables and observability. A persistent WebSocket backend and a RabbitMQ consumer need a suitable long-running service rather than assuming any request-scoped function keeps connections forever. These are architecture discussion notes, not a claim that we deployed or benchmarked Vercel.

Official references: https://nextjs.org/docs/app and https://vercel.com/docs/functions. Check current hosting limits when actually choosing a production platform. This workshop performs no hosted deployment.
