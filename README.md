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
| Overview, plan, limits, payment and packs | `/w/{id}`, `/w/{id}/plan` |
| New interview from the catalogue or a job description | `/w/{id}/interviews/new` |
| Interview, report, transcript | `/w/{id}/interviews/{sessionId}`, `…/report`, `…/transcript` |
| Skills with their evidence, adaptive interview | `/w/{id}/knowledge` |
| Quizzes and cards to repeat | `/w/{id}/quizzes`, `/w/{id}/quizzes/{quizId}`, `/w/{id}/quizzes/review` |
| History and progress by topic | `/w/{id}/interviews`, `/w/{id}/progress` |
| CVs | `/w/{id}/cvs` |
| Create an organization | `/organizations/new` |
| Members, roles and invitations | `/w/{id}/members`, `/workspace-invitation` |
| Templates of an organization | `/w/{id}/templates` |
| Name, self-training, transfer and closing of an organization | `/w/{id}/settings` |

[permissions.ts](src/lib/workspace/permissions.ts) hides the actions that a role does not have. The Backend checks every request again.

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

See the [environment template](.env.local.example) for the defaults. The plan page follows the Backend: it offers a payment only when the Backend has a payment provider, and it shows no limits for a self-hosted installation.

## Development

```bash
npm run lint
npm run typecheck
npm run build
npm test -- --run
npm run test:e2e
```

The browser tests replace the Backend with a fake in [e2e/support](e2e/support/), so they need no running services. These variables are optional:

| Variable | Purpose |
| --- | --- |
| `E2E_PORT` | Port of the tested app, 3000 by default |
| `E2E_CHANNEL` | An installed browser instead of the one of Playwright, for example `msedge` |
| `NEXT_DIST_DIR` | Another build folder, so a build does not disturb a running dev server. Next.js then adds it to `tsconfig.json`, so restore that file |

### Contracts with the Backend

The types in [src/lib/contracts](src/lib/contracts/) are generated from copies of the Backend schemas in [contracts](contracts/README.md). `npm run contracts:sync` updates them, and `npm run contracts:check` fails in CI when they differ.

### Interview connection

[conversation.ts](src/lib/interview/conversation.ts) is a pure reducer that holds every rule of the conversation. [connection.ts](src/lib/interview/connection.ts) moves frames between it and the socket. The connection token goes only into the first message, and every reconnect takes a new one.

### Extension point

Another edition can add menu items and pages without changes to the files of this repository. It replaces the folder [src/extension](src/extension/) before `next build`, for example with a `COPY` in its Dockerfile. The folder must have two modules, and the stubs of the open edition are both empty.

| Module | Export | Purpose |
| --- | --- | --- |
| `navigation.ts` | `extensionNavigation(workspace)` | Menu items for a workspace and the role in it, with texts in both languages |
| `pages.ts` | `extensionPages` | Pages under `/w/{workspaceId}/`, as a path like `samples/:sampleId` and a client component that gets `params` |

- The types are in [types.ts](src/lib/extension/types.ts). Other files in the folder are free, and `@/` works in them.
- A page is inside the workspace, so `useWorkspace()` works in it. It must check the role itself, because a hidden menu item does not close an address.
- The routes of this repository win over an extension page with the same address.
- The links of emails can use `/workspace-page/{path}?workspace_id={id}`. It leads to `/w/{id}/{path}` and keeps the rest of the query, also through the login.
- `navigation.ts` is a part of every page. Keep the pages out of its imports.

The [App Router](src/app/) defines pages and auth handlers. Shared UI components live in [src/components](src/components/), and [src/lib](src/lib/) holds API clients, hooks, and utilities.

## License

The frontend is licensed under the [Apache License 2.0](LICENSE).
