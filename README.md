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

## Requirements

Install Node.js 20.19+ (20.x), 22.13+ (22.x), or 24+ and GNU Make. The npm scripts in [package.json](package.json) also work directly.

## Quick start

```bash
make setup
test -f .env.local || cp .env.local.example .env.local
```

The template points to a local gateway on port 8080. The [Infra repository](https://github.com/fedorakooo/AI-Interview-Tutor-Infra) describes how to start it together with the Backend. The Backend must allow this origin: `CORS_ALLOWED_ORIGINS='["http://localhost:3000"]'`. Then start the dev server.

```bash
make dev
```

Open [localhost:3000](http://localhost:3000) using the exact hostname allowed by Backend CORS.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Browser-visible URL of this app |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL for REST requests |
| `NEXT_PUBLIC_WS_BASE_URL` | Base URL for WebSocket connections |

See the [environment template](.env.local.example) for the defaults. The plan page follows the Backend: it offers a payment only when the Backend has a payment provider, and it shows no limits for a self-hosted installation.

## Development

See the [project map](CLAUDE.md) and [naming and structure rules](AGENTS.md#naming-and-structure).

Run `make help` for available targets. Use `make check` to validate contracts, lint, type-check and run unit tests. Use `make build` for the production build.

## Testing

Install Chromium once with `npx playwright install chromium`, then run `make test-e2e`.

The browser tests replace the Backend with a fake in [e2e/support](e2e/support/), so they need no running services. These variables are optional:

| Variable | Purpose |
| --- | --- |
| `E2E_PORT` | Port of the tested app, 3000 by default |
| `E2E_CHANNEL` | An installed browser instead of the one of Playwright, for example `msedge` |
| `NEXT_DIST_DIR` | Another build folder, so a build does not disturb a running dev server. Next.js then adds it to `tsconfig.json`, so restore that file |
| `E2E_SCREENSHOTS` | A folder for pictures of the main screens in both languages, on a desktop and a phone. Without it, that spec is skipped. CI keeps the pictures of a run for a week |

### Scenarios on a running installation

[playwright.stack.config.ts](playwright.stack.config.ts) runs the scenarios of [e2e-stack](e2e-stack/) against a real Backend with a live model. It starts no services and replaces nothing. Each run creates new accounts, and a slow model can make it take an hour.

```bash
npx playwright test -c playwright.stack.config.ts
```

| Variable | Purpose |
| --- | --- |
| `STACK_UI_URL` | Address of this app |
| `STACK_API_URL` | Address of the gateway |
| `STACK_MAIL_URL` | Mail sink. `GET /messages?to=<email>` returns a list of `{to, subject, text}` |
| `STACK_CV_PATH` | PDF file with a text layer for the personal scenario |
| `STACK_ADMIN_USERNAME`, `STACK_ADMIN_PASSWORD` | Platform administrator who confirms the pilot of the organization. A self-hosted installation does not need them |
| `STACK_SCREENS` | Optional folder for a picture of each main step |

`E2E_CHANNEL` works here too.

### Live MFA check

`npm run test:mfa:live` signs in to a local build that is connected to a disposable Backend. It enables MFA permanently, so give it a new platform administrator in `MFA_USERNAME` and `MFA_PASSWORD`. `MFA_ORIGIN` is the address of the app, `http://127.0.0.1:37422` by default.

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

## License

The frontend is licensed under the [Apache License 2.0](LICENSE).
