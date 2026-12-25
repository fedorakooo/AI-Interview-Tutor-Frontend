# Frontend instructions

## Development

- See [README](README.md) for Node.js versions and local integration. Run `make help` for commands.
- Run `make check` after code changes. Run `make build` for production configuration or routing changes and `make test-e2e` for browser flows.
- Keep TypeScript strict. Validate external data before relying on its type.
- Check [client messages](src/lib/contracts/interview-protocol.ts) and the server contract together when changing WebSocket behavior. Mocked tests alone cannot establish compatibility.

## Comments

- Use names and types for intent. Skip file summaries, decorative dividers and comments that repeat the implementation.
- Reserve short JSDoc for non-obvious public guarantees. Preserve deprecations, tool directives and reasons for compatibility workarounds.

## Git

- Use `refactor: <Message>` without a scope. Start with a capitalized English imperative verb.
- Never add Codex as a co-author. Verify the branch, commit subjects, author and trailers before pushing.

## References

- [GitHub Issues](docs/agents/issue-tracker.md)
- [Triage labels](docs/agents/triage-labels.md)
- [Domain documentation](docs/agents/domain.md)
