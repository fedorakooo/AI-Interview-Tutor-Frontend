# AI Interview Tutor Frontend

**The web interface for technical interview preparation.** This repository contains the Next.js routes and components for account access, written interviews with an AI interviewer, reports, and progress charts.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](package.json)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](package.json)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue)](LICENSE)

<p align="center">
  <a href="#quick-start"><strong>Run locally</strong></a> &nbsp;·&nbsp;
  <a href="#configuration"><strong>Configuration</strong></a> &nbsp;·&nbsp;
  <a href="#development"><strong>Development</strong></a>
</p>

---

## What a person can do

Every screen of a workspace lives under `/w/{workspaceId}`, so the address names the workspace, and two tabs can show two of them.

| Section | Address |
| --- | --- |
| Overview, trial and limits | `/w/{id}`, `/w/{id}/plan` |
| New interview from the catalogue or a job description | `/w/{id}/interviews/new` |
| Interview, report, transcript | `/w/{id}/interviews/{sessionId}`, `…/report`, `…/transcript` |
| History and progress by topic | `/w/{id}/interviews`, `/w/{id}/progress` |
| CVs | `/w/{id}/cvs` |

## Quick start

Install Node.js 20.9 or later and run these commands from the frontend repository root.

```bash
npm ci
cp .env.local.example .env.local
```

The template points to a local gateway on port 8080. The [Infra repository](https://github.com/fedorakooo/AI-Interview-Tutor-Infra) describes how to start it together with the Backend. The Backend must allow this origin: `CORS_ALLOWED_ORIGINS='["http://localhost:3000"]'`. Then start the dev server.

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000) and not `127.0.0.1`, because the Backend compares the origin.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Browser-visible URL of this app |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL for REST requests |
| `NEXT_PUBLIC_WS_BASE_URL` | Base URL for WebSocket connections |
| `NEXT_PUBLIC_FEATURE_ADMIN_OPS` | Shows the operations page to platform admins |

See the [environment template](.env.local.example) for the defaults.

## Development

```bash
npm run lint
npm run typecheck
npm run build
npm test -- --run
npm run test:e2e
```

The browser tests replace the Backend with a fake in [e2e/support](e2e/support/), so they need no running services.

### Contracts with the Backend

The types in [src/lib/contracts](src/lib/contracts/) are generated from copies of the Backend schemas in [contracts](contracts/README.md). `npm run contracts:sync` updates them, and `npm run contracts:check` fails in CI when they differ.

### Interview connection

[conversation.ts](src/lib/interview/conversation.ts) is a pure reducer that holds every rule of the conversation. [connection.ts](src/lib/interview/connection.ts) moves frames between it and the socket. The connection token goes only into the first message, and every reconnect takes a new one.

The [App Router](src/app/) defines pages and auth handlers. Shared UI components live in [src/components](src/components/), and [src/lib](src/lib/) holds API clients, hooks, and utilities.

## License

The frontend is licensed under the [Apache License 2.0](LICENSE).
