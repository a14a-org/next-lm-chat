# AGENTS.md

For anyone (person or automated agent) who changes, checks, merges or follows a
deploy of this repo. Every statement was checked against the repo or the live
site on 12 Dec 2026. "unknown" means it could not be established from either.

## What this is

A chat interface for language models behind an OpenAI-compatible API. One
Next.js 16 app (App Router, React 19, TypeScript, Tailwind 4), built and run
with Bun. It is live at https://chat.a14a.org.

- One page: `/`.
- Four API routes under `/api/v1/` (`models`, `chat/completions`, `completions`,
  `embeddings`) that forward to the backend set in `LM_STUDIO_API_URL`. Without
  `LM_STUDIO_API_KEY`, or when the backend fails, they answer with mock data
  (`src/services/api/mockData.ts`).
- `/version.json` reports the commit that was built.
- No database, no login, no middleware.

## Verify

```bash
bun install --frozen-lockfile
bunx playwright install chromium     # once per machine; CI adds --with-deps
bun run verify
```

`bun run verify` runs the steps of the CI `build` job in CI's order and stops at
the first failure: `lint` (Biome), `typecheck` (`tsc --noEmit`), `test:unit`
(`bun test`), `build` (`next build`), a check that `.next` exists, `test:smoke`
(Playwright, Chromium, one test that loads `/`).

Measured on 12 Dec 2026: lint 0 errors and 37 warnings (warnings do not fail),
5 unit tests in 2 files pass, 1 smoke test passes.

The check to read on a pull request is `ci-ok`. It is green only when every
other job in `.github/workflows/ci.yml` ended as success or skipped. A new CI
job must be added to the `needs` list of `ci-ok`. On 12 Dec 2026 branch
protection on `main` required the check `build`, not `ci-ok`.

When CI gains a step, add the same step to the `verify` script in
`package.json`.

## Test environment

- Runtime: Bun. `.tool-versions` and the `Dockerfile` say 1.4.5. No Node pin
  exists in the repo (see Known traps).
- No secrets, no services and no environment variables are needed for
  `bun run verify` or to start the built app. Without `LM_STUDIO_API_KEY` the
  API routes answer with mock data.
- `test:smoke` starts `bun run dev` itself and needs port 3000 free
  (`playwright.config.ts`). Outside CI it reuses whatever already listens on
  port 3000, so make sure that is this app.
- `test:unit` runs `bun test src/**/*.test.ts`. Keep unit tests under `src/`
  with a name ending in `.test.ts`.
- Start the production build locally the way the `Dockerfile` does:

  ```bash
  SOURCE_COMMIT=$(git rev-parse HEAD) bun run build
  cp -R .next/static .next/standalone/.next/static
  cp -R public .next/standalone/public
  PORT=34917 HOSTNAME=127.0.0.1 node .next/standalone/server.js
  curl -s http://127.0.0.1:34917/version.json
  ```

- Environment variables are listed in `README.md`. A real chat answer needs a
  reachable backend and `LM_STUDIO_API_KEY`; do not invent one.
- Error reporting (Sentry SDK, sending to the host in `next.config.ts`) is on
  only when `NODE_ENV` is `production` and `NEXT_PUBLIC_SENTRY_DSN` was set at
  build time. Source maps upload only when `SENTRY_AUTH_TOKEN` is set at build
  time. Neither is needed for the checks.

## Deploy

The machine-readable facts are in [`.a14a/deploy.json`](.a14a/deploy.json).

- One Coolify app builds `main` with the `Dockerfile` and serves
  https://chat.a14a.org. No watch paths are set, so every push to `main`
  deploys, including changes to documentation only.
- Coolify does not wait for GitHub Actions. Branch protection keeps commits
  without a green `build` check off `main`.
- The Coolify health check is not enabled, and the app has no health route.
  `GET /` answering 200 is the health signal.
- A deploy is done when `https://chat.a14a.org/version.json` reports the merged
  commit and the smoke paths in `.a14a/deploy.json` answer as listed.
- `/version.json` takes the commit from the `SOURCE_COMMIT` build argument
  (`Dockerfile`, then `next.config.ts`). Whether Coolify passes that argument
  to this app's Docker build: unknown until the first deploy with this route.
  If it does not, the route answers `"commit": "unknown"`.
- No migrations and no start-up jobs: the container runs `node server.js`.
- Rollback: redeploy the previous commit in Coolify. Owner only.
- Which environment variables are set in production: unknown.

## Never without the owner

- Anything in Coolify: deploy, redeploy, rollback, settings, environment
  variables.
- Merging to `main` or pushing to it. Every push to `main` is a production
  deploy.
- Changing the Bun version or the base image in the `Dockerfile`.
- Repository settings, branch protection, secrets.
- Putting private information in this repo. It is public: no internal host
  names, no credentials, no customer data, also not in pull request text.
- Merging or changing someone else's pull request, including dependency
  update pull requests.

## Known traps

- **CI installs the latest Bun, production builds with 1.4.5** (12 Dec 2026).
  `ci.yml` has `bun-version: latest`; the `Dockerfile` and `.tool-versions`
  pin 1.4.5; `@types/bun` is 1.4.4. A green CI run is not proof for the
  production Bun version.
- **The Docker image is not built in CI.** A broken `Dockerfile` shows up
  first as a failed production deploy.
- **The production container starts with `node server.js` inside the
  `oven/bun` image.** Whether that `node` is Node.js or Bun: unknown.
- **`next build` and `next dev` can stop once with a security notice** when a
  coding agent starts them (seen 12 Dec 2026, Next.js 16.4.3). They exit with
  code 1 and print an upgrade suggestion; the same command passes when run
  again. This did not happen in CI. Do not upgrade Next.js as part of other
  work; dependency updates come through their own pull requests.
- **`next dev` writes a block into `AGENTS.md`** when a coding agent starts it
  (seen 12 Dec 2026; `test:smoke` starts `next dev`). Check `git status`
  before you commit and leave that block out.
- **Every push to `main` deploys**, see Deploy.
- **`/robots.txt` and `/sitemap.xml` answer 404** on the live site (12 Dec
  2026). The repo has neither.
- **The API routes are open.** `/api/v1/*` on the live site answers without a
  login (12 Dec 2026, `GET /api/v1/models` answered 200).
- **`.dockerignore` excludes `*.md`.** Markdown files are not in the image.
