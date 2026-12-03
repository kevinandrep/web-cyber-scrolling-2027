# Repository Guidelines

## Project Structure & Module Organization

This repository uses Next.js App Router, TypeScript and CSS Modules. Keep application code in `src/`, grouped by feature or domain rather than by file type alone. Put reusable UI or utility code in clearly named shared directories such as `src/components/` and `src/lib/`. Place static assets in `public/` (or `src/assets/` when imported by code), and keep tests near the code they cover or in `tests/` for end-to-end coverage.

Do not commit generated output, dependencies, credentials, or machine-specific settings. Use `.env.example` to document required configuration without values.

## Build, Test, and Development Commands

Install dependencies with `pnpm install`. Canonical commands:

- `pnpm dev` — run the local development server.
- `pnpm build` — create a production build.
- `pnpm lint` — check code quality and formatting rules.
- `pnpm test` — run the automated test suite.

Use the repository's declared package manager and lockfile; do not introduce a second lockfile.

## Coding Style & Naming Conventions

Use 2-space indentation for JSON, YAML, CSS, and JavaScript/TypeScript. Prefer TypeScript for new application code, `PascalCase` for React components and exported types, `camelCase` for functions and variables, and `kebab-case` for non-component filenames (for example, `user-profile.ts`). Keep modules focused, avoid unused exports, and favor explicit names over abbreviations.

Run the configured formatter and linter before committing. Do not disable rules without a narrowly documented reason.

## Testing Guidelines

Add tests with each behavior change, including regressions for fixed defects. Name tests after observable behavior, such as `user-profile.test.ts` or `shows an error for an invalid email`. Keep tests deterministic: mock external services and avoid real secrets or network dependencies. Run the full test and lint commands before opening a pull request.

## Commit & Pull Request Guidelines

Git history is not available yet, so use concise Conventional Commit-style subjects: `feat: add account settings`, `fix: handle empty response`, or `docs: clarify setup`. Keep commits small and single-purpose.

Pull requests should explain the change and verification performed, link relevant issues, and include screenshots or recordings for visible UI changes. Call out configuration, migration, or security implications explicitly.
