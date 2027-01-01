# 🌿 EcoShop

A showcase (catalog) of sustainable products with an AI material scanner. Full-stack portfolio project: Astro, React, Next.js 15, TypeScript, PostgreSQL, Redis, Docker, Azure Custom Vision and Google Gemini.

> **Scope:** EcoShop is a catalog. There is no cart, order or payment.
> **Status:** under development, not in production. What is implemented and what is missing is in [`docs/capabilities/README.md`](docs/capabilities/README.md) (written in English).

## What it does

- Catalog with search, category filter and product detail (including certifications).
- Sign-up and sign-in (JWT in an httpOnly cookie, `SameSite=lax`), user profile.
- ADMIN panel for products, categories, brands and certificates.
- **EcoScan:** upload a photo, identify the material (Azure Custom Vision) and explain its sustainability (Gemini).
- Sustainability chat for signed-in users.

## Run

Requirements: Node 22 (`.nvmrc`), Docker.

```bash
cp .env.example .env        # fill in the REQUIRED variables (below) and, for AI, GEMINI_KEY and AZURE_VISION_*
docker compose up --build   # app at http://localhost:3000 · GET /api/health
```

No secret has a default value: without `JWT_SECRET`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `ADMIN_PASSWORD` (12+ characters) and `SEED_USER_PASSWORD` (12+ characters), `docker compose up` fails naming the missing variable. `.env.example` explains how to generate each value. In development Compose also loads `docker-compose.override.yml`, which publishes Postgres and Redis on `127.0.0.1` and runs the demo seed; the ADMIN is created by `prisma/seed-admin.ts`.

Without Docker: start Postgres 16 and Redis 7, export `DATABASE_URL` and `REDIS_URL` (templates in `.env.example`), then run `npm ci && npx prisma migrate deploy && npm run dev` (API on port 3001) and, in another terminal, `npm ci --prefix web && npm run dev:web` (site on port 3000). To create the ADMIN outside Docker, with `ADMIN_PASSWORD` set in `.env` (or `.env.local`):

```bash
npm run seed:admin
```

See [`docs/guides/run-and-test.md`](docs/guides/run-and-test.md).

## Verify

```bash
npm run lint && npx tsc --noEmit && npm test && npm run sdd:check && npm run build
npm run check --prefix web && npm run build --prefix web
```

`npm test` needs Postgres and Redis, **using a test database** (tests create `@test.local` users); use a separate database and, preferably, another Redis db (e.g. `redis://localhost:6379/1`).

## Verified status (2027-01-01)

- `npm run lint`: 0 errors, 7 warnings · `npx tsc --noEmit`: clean.
- `npm test`: 184 tests, 183 pass, 1 skipped.
- `docker compose up --build`: all services healthy; sign-in, session refresh and photo upload checked.
- Not exercised: the real Azure Custom Vision and Gemini services, and the deploy to a server.

Requirement by requirement: [`docs/capabilities/README.md`](docs/capabilities/README.md).

## Spec-Driven Development

Project rules: [`.specify/memory/constitution.md`](.specify/memory/constitution.md) · behavior per capability: [`docs/capabilities/`](docs/capabilities/README.md) · decisions: [`docs/architecture/adr/`](docs/architecture/adr/README.md) · workflow: [`docs/guides/sdd-flow.md`](docs/guides/sdd-flow.md) · Claude Code instructions: [`CLAUDE.md`](CLAUDE.md). The code base and the documentation are English-only (ADR-0023); `docs/discovery/` is a frozen snapshot and stays in Portuguese.

## Stack

Astro 7 · React 19 · Motion · Next.js 15 (API) · TypeScript · Prisma 7 + PostgreSQL 16 · Redis 7 · Zod · jose · Tailwind · GitHub Actions.

## License

Portfolio project. Free to use as a reference.
