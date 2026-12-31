# AI Interview Tutor Frontend

@AGENTS.md

## Project map

See [naming and structure](AGENTS.md#naming-and-structure) for code conventions.

### Directory structure

```text
src/app/                Next.js routes
src/components/         React components grouped by feature. ui/ holds the shared primitives
src/components/common/  Shared application components, including inline error messages
src/lib/                State, API access and rules without markup
src/extension/          Stubs that another edition replaces
src/test/               Vitest setup and shared helpers
contracts/              Copies of the Backend schemas
scripts/                Contract generation and the live MFA check
e2e/                    Playwright tests with a fake Backend in support/
e2e-stack/              Playwright scenarios for a running installation
```

## Routes

| Path in `src/app` | Purpose |
| --- | --- |
| `(marketing)` | Landing and pricing pages |
| `(auth)` | Login, signup, password reset and email verification |
| `(app)` | Signed-in pages |
| `(app)/w/[workspaceId]` | Interviews, CVs, quizzes, templates, members and plan of a workspace |
| `(app)/w/[workspaceId]/[...path]` | Pages of the extension |
| `(app)/workspace-page` | Links of emails, redirected into a workspace |
| `(app)/admin` | Platform administration |
| `api/auth` | Login, refresh and logout. These routes keep the refresh token in a cookie |

## Library

| Path in `src/lib` | Responsibility |
| --- | --- |
| `hooks` | Shared React hooks |
| `validations` | Input validation |
| `api/core.ts` | Typed client. Components and hooks use it instead of `fetch` |
| `api/client.ts` | Requests, session refresh and errors behind `core` |
| `auth` | Session lifecycle, tokens and redirects |
| `contracts` | Generated types. Never edit them by hand |
| `interview/conversation.ts` | Pure reducer with every rule of the conversation |
| `interview/connection.ts` | WebSocket frames between the reducer and the server |
| `workspace` | Current workspace, permissions, limits and cache |
| `query-keys.ts` | Keys of TanStack Query |
| `i18n/messages` | English and Russian texts. Keep both complete |
| `extension` | Types and lookup of the extension point |

Tests are next to the code as `*.test.ts` and `*.test.tsx`.

## Contracts

| Command | Effect |
| --- | --- |
| `npm run contracts:sync` | Copies the schemas from a Backend checkout and generates the types |
| `npm run contracts:generate` | Generates the types from the committed copies |
| `npm run contracts:check` | Fails when the types differ from the copies. Add `-- --backend` to compare with a Backend checkout |
