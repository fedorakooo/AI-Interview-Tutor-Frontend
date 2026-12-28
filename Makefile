.PHONY: help setup dev build lint typecheck test test-unit test-e2e contracts-check edition-check check-fast check

help:
	@echo "make setup       Install locked dependencies"
	@echo "make dev         Start Next.js in development mode"
	@echo "make build       Build for production"
	@echo "make lint        Run ESLint"
	@echo "make typecheck   Check TypeScript"
	@echo "make test-unit   Run Vitest once (alias: test)"
	@echo "make test-e2e    Run Playwright in Chromium"
	@echo "make contracts-check  Verify generated API types"
	@echo "make edition-check    Check that the sources name no paid module"
	@echo "make check-fast  Run lint and type checks"
	@echo "make check       Run check-fast, contract and edition checks and unit tests"

setup:
	npm ci

dev build lint typecheck:
	npm run $@

test: test-unit

test-unit:
	npm test -- --run

test-e2e:
	npm run test:e2e

check-fast: lint typecheck

contracts-check:
	npm run contracts:check

# Git grep ends with 1 when it finds nothing. Any other result is a failure.
edition-check:
	@git grep -niE 'ai[-_]interview[-_](tutor[-_])?enterprise' -- ':!*.md'; test $$? = 1 \
		|| { echo "[ERROR] The sources of the open edition name the paid module" >&2; exit 1; }

check: contracts-check edition-check check-fast test-unit
