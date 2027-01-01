# Running and testing

## Prerequisites
Node 22 (`.nvmrc`), Docker (or local Postgres 16 and Redis 7).

## Run the application
1. `cp .env.example .env` and fill in `JWT_SECRET` (≥ 32 characters), `GEMINI_KEY`, `AZURE_VISION_*` if you will use the AI.
2. `docker compose up --build` (brings up the public server `web`, the API `app`, Postgres and Redis; applies migrations and seed).
3. Open http://localhost:3000. `GET /api/health` should respond 200.

Demo accounts use `SEED_USER_PASSWORD` (for example `john@customer.com`); the ADMIN is `ADMIN_EMAIL` with `ADMIN_PASSWORD`.

## Run without Docker
1. Bring up Postgres and Redis; export `DATABASE_URL` and `REDIS_URL`.
2. `npm ci && npx prisma migrate deploy && npm run dev` starts the API on port 3001.
3. In another terminal: `npm ci --prefix web && npm run dev:web` starts the pages on http://localhost:3000. It reads `JWT_SECRET` from `.env`; both must use the same value.

## Tests
1. With Postgres and Redis up and `DATABASE_URL`/`REDIS_URL` pointing to a **test** database (the tests create data with `@test.local` emails).
2. `npx prisma migrate deploy` (a database created before ADR-0023 has the old Portuguese schema: recreate it with `npx prisma migrate reset`, which destroys its data; the project keeps a single `init` migration)
3. `npm test` — expected: all pass; `todo` tests are known defects.

## Full checks (the CI ones)
`npm run lint` · `npx tsc --noEmit` · `npm test` · `npm run sdd:check` · `npm run build` · `npm run check --prefix web` · `npm run build --prefix web`.

## Browser tests (Playwright)
With a migrated and seeded database and `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET` and `SEED_USER_PASSWORD` exported: `npm run test:e2e --prefix web`. It builds and starts both servers. To test a stack that is already running, set `BASE_URL`. First time only: `npx --prefix web playwright install chromium`.
