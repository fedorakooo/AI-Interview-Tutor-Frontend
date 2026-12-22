# Contracts with the Backend

| File | Content |
| --- | --- |
| `platform-core.openapi.json` | Copy of `tests/e2e/snapshots/platform-core.openapi.json` of the Backend |
| `interview-protocol.schema.json` | JSON Schema of the interview WebSocket protocol, exported from `interview_protocol.py` of Interview Runtime |
| `platform-core.pending.openapi.json` | Routes that the Backend is still building. Written by hand, deleted when they appear in the snapshot |

The types in `src/lib/contracts/` are generated from these files and committed too.

```bash
# CONTRACTS_PYTHON names a Python with pydantic. The default is `python`.
npm run contracts:sync -- ../AI-Interview-Tutor-Backend            # copy the schemas and generate the types
npm run contracts:generate                                         # generate the types only
npm run contracts:check                                            # the CI check
npm run contracts:check -- --backend ../AI-Interview-Tutor-Backend # also compare the copies with a Backend checkout
```

## What the CI check catches

- Types that were edited by hand or not generated again after a change of a schema.
- Code that calls a route, sends a field or reads a value that the committed schemas do not have. `npm run typecheck`
  finds it, because every request to Platform Core goes through the typed `core` client.
- A pending route that the Backend has published: the generation fails until it leaves the pending file.

## What it does not catch

The CI of this repository has no Backend files, so it cannot see that the Backend has changed after the last sync. Run the
check with `--backend` before a release and after every merge in the Backend that touches the API or the protocol.
