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

## Candidate experience

The UI has screens for onboarding, interviews, session reports and transcripts, and practice plans. Screens that fetch or save application data depend on the API available in the configured environment.

For the private beta, the planned UI guides candidates from choosing a target role to taking a spoken diagnostic, reviewing the evidence behind their feedback, and following up with targeted practice. The dashboard will show readiness for each goal and the next step.

## Quick start

Install Node.js 20.9 or later and run these commands from the frontend repository root.

```bash
npm ci
cp .env.local.example .env.local
```

Set the endpoint URLs in `.env.local` for the environment you want to use, then start the dev server.

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Browser-visible URL of this app |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL for REST requests |
| `NEXT_PUBLIC_WS_BASE_URL` | Base URL for WebSocket connections |

See the [environment template](.env.local.example) for defaults and feature flags.

## Development

```bash
npm run lint
npm run typecheck
npm run build
```

The [App Router](src/app/) defines pages and auth handlers. Shared UI components live in [src/components](src/components/), and [src/lib](src/lib/) holds API clients, hooks, and utilities.

## License

The frontend is licensed under the [Apache License 2.0](LICENSE).
