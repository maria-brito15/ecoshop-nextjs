# EcoShop

[Português](README.md) · **English**

A catalog of sustainable products with an AI material scanner. It is a showcase: there is no cart, order or payment.

![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white)

> **Status:** under development, not in production. What is implemented and what is missing is in [`docs/capabilities/`](docs/capabilities/README.md).

<img src="prints/home.png" alt="EcoShop home page" width="420" />

## Features

- Catalog with search, category filter and product pages, including certifications
- Sign-up, login and user profile
- Admin panel for products, categories, brands and certificates
- EcoScan: identifies the material in a photo and explains its sustainability
- Sustainability chat API, with no interface yet

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) and React 19 |
| Language | TypeScript |
| Styles | Tailwind CSS |
| Database | PostgreSQL 16 with Prisma 7 |
| Cache | Redis 7 |
| AI | Azure Custom Vision and Google Gemini |
| Login and validation | JWT (jose) in an `httpOnly` cookie and Zod |
| Infrastructure | Docker Compose and GitHub Actions |

## Getting started

You need Docker and, to run without containers, Node.js 22.

```bash
git clone https://github.com/maria-brito15/ecoshop-nextjs.git
cd ecoshop-nextjs
cp .env.example .env
docker compose up --build   # http://localhost:3000
```

Fill in `.env` before starting. These variables are required, and Docker Compose tells you if one is missing:

| Variable | Note |
|---|---|
| `JWT_SECRET` | Session secret |
| `POSTGRES_PASSWORD`, `REDIS_PASSWORD` | Service passwords |
| `ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | At least 12 characters |
| `GEMINI_KEY`, `AZURE_VISION_*` | Only for the AI features |

`.env.example` explains how to generate each value. In development, Compose also loads demo data.

**Without Docker:** start PostgreSQL 16 and Redis 7, set `DATABASE_URL` and `REDIS_URL`, and run:

```bash
npm ci
npx prisma migrate deploy
npx tsx prisma/seed-admin.ts   # creates the administrator
npm run dev
```

The `npm run seed:admin` command does not work, because it is in the wrong place in `package.json`. More details in [`docs/guides/run-and-test.md`](docs/guides/run-and-test.md).

## Project structure

```
app/            # pages and API routes
services/       # business rules
lib/            # shared code
prisma/         # data model, migrations and seed data
tests/          # tests
specs/          # change specifications
docs/           # capabilities, architecture and guides
scripts/        # project checks
```

## Documentation

The project follows Spec-Driven Development. The code and documentation are in English, except for `docs/discovery/`, a frozen snapshot in Portuguese.

| Topic | Document |
|---|---|
| Project rules | [`constitution.md`](.specify/memory/constitution.md) |
| Behavior by feature | [`docs/capabilities/`](docs/capabilities/README.md) |
| Architecture decisions | [`docs/architecture/adr/`](docs/architecture/adr/README.md) |
| Workflow | [`docs/guides/sdd-flow.md`](docs/guides/sdd-flow.md) |
| Claude Code instructions | [`CLAUDE.md`](CLAUDE.md) |

## Tests

```bash
npm run lint && npx tsc --noEmit && npm test && npm run sdd:check && npm run build
```

`npm test` needs PostgreSQL and Redis. Use a separate database, since the tests create users.

## Limitations

Status verified on 2026-11-10, with details in [`docs/discovery/2026-11-coleta/`](docs/discovery/2026-11-coleta) (in Portuguese):

- Of 47 tests, 40 pass, 6 are marked as pending because of known defects and 1 is skipped.
- All 5 recorded GitHub Actions runs failed in the `Lint & Build` job.
- `npm run sdd:check` fails: three tasks in `specs/` do not reference a requirement. On Windows, there is also a problem with file paths.
- The `/ia-scan` page is open to visitors but should require login.
- The viewed-products history in the profile is not recorded yet.
- The real Azure Custom Vision integration has not been tested.

## License

Portfolio project. Free to use as a reference.

---

Developed by [Maria Brito](https://dudabrito.netlify.app/)

If this project helped you, [buy me a coffee on Ko-fi](https://ko-fi.com/dudapbrt) ☕
