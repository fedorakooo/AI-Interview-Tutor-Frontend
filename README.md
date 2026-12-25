# AI Interview Tutor Frontend

**The web interface for technical interview preparation.** This repository contains the Next.js routes and components for account access, candidate onboarding, interview sessions, reports, and practice screens.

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

Install Node.js 20.19+ (20.x), 22.13+ (22.x), or 24+ and GNU Make. You can also use the npm commands in [package.json](package.json) directly.

## Quick start

From the repository root, copy the template only if you have no local configuration.

```bash
make setup
test -f .env.local || cp .env.local.example .env.local
```

Set the endpoint URLs in `.env.local` for the environment you want to use, then start the dev server.

```bash
make dev
```

Open [localhost:3000](http://localhost:3000).

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Browser-visible URL of this app |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL for REST requests |
| `NEXT_PUBLIC_WS_BASE_URL` | Base URL for WebSocket connections |

See the [environment template](.env.local.example) for defaults and feature flags.

For the local gateway, follow the [Infra setup](https://github.com/fedorakooo/AI-Interview-Tutor-Infra). The current interview client uses a different WebSocket handshake from Interview Runtime.

## Development

Run `make help` for available commands and `make check` for lint, type checks and unit tests. Use `make build` to check the production build after configuring the public URLs.

## Testing

Install Chromium once with `npx playwright install chromium`, then run `make test-e2e`. Playwright starts its own server on port 3100. The browser tests use mocked API responses.

The equivalent npm commands for individual checks are below.

```bash
npm run lint
npm run typecheck
npm test -- --run
npx playwright install chromium
npm run test:e2e
npm run build
```

## License

The frontend is licensed under the [Apache License 2.0](LICENSE).
