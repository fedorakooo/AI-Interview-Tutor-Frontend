# Frontend instructions

## Development

- See [README](README.md) for Node.js versions and local integration. Run `make help` for commands.
- Run `make check` after code changes. Run `make build` for production configuration or routing changes and `make test-e2e` for browser flows.
- Keep TypeScript strict. Validate external data before relying on its type.
- Check [client messages](src/lib/contracts/interview-protocol.ts) and the server contract together when changing WebSocket behavior. Mocked tests alone cannot establish compatibility.

## Naming and structure

- Choose unambiguous names that describe the domain. Prefer full words to abbreviations unless the short form is
  standard in context, such as HTTP or ID. Use verbs for actions and nouns for values, classes and constants.
- Give each function, method and class one responsibility. Split complex operations into focused steps and group
  related code by feature.
- Reuse logic that implements the same rule. Prefer the simplest solution that meets the requirement.
  Avoid wrappers and abstractions that only anticipate future use.
- When adding or moving a directory or entry point, update the [project map](CLAUDE.md) in the same change.
- Use camelCase for functions, methods and variables, PascalCase for types, classes and React components,
  and the use prefix for hooks. Preserve snake_case API fields.
- Keep rendering in components, shared stateful behavior in hooks and pure rules in feature modules.
  Reuse existing UI primitives and typed clients.

## Code style

- Write code, comments, names and commit messages in English. Other languages appear only in localized content and its tests.
- Keep behavior consistent with the name. Make side effects explicit.
- Return early. Handle the exceptional case first with `return`, `throw` or `continue`. Do not wrap the main path in
  `if`, and do not add `else` after a jump.
- Start a file with code. No file descriptions or header comments. Shebangs, tool directives, licences and notices
  of generated files are allowed.
- ESLint checks early returns with `no-else-return` and `no-lonely-if`.
- Use names and types for intent. Skip decorative dividers, comments that repeat the implementation, and words without technical information.
- Reserve short JSDoc for non-obvious public guarantees. Preserve deprecations, tool directives and reasons for compatibility workarounds.

## Git

- Use `refactor: <Message>` without a scope. Start with a capitalized English imperative verb.
- Never add Codex as a co-author. Verify the branch, commit subjects, author and trailers before pushing.

## References

- [Project map](CLAUDE.md)
- [GitHub Issues](docs/agents/issue-tracker.md)
- [Triage labels](docs/agents/triage-labels.md)
- [Domain documentation](docs/agents/domain.md)
