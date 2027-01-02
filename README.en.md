# EcoShop

[Português](README.md) · **English**

A catalog of sustainable products with an AI material scanner. Products of the EcoShop brand have a complete store, with cart, payment and receipt, all simulated: nothing is charged or delivered.

![Astro 7](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-8E75B2?logo=googlegemini&logoColor=white)

**Demo:** https://maria-brito15.github.io/ecoshop-nextjs/ ([in Portuguese](https://maria-brito15.github.io/ecoshop-nextjs/pt/))

> **Status:** under development, not in production. What is implemented and what is missing is in [`docs/capabilities/`](docs/capabilities/README.md).

<img src="prints/home.png" alt="EcoShop home page" width="420" />
<img src="prints/account.png" alt="Account with personal data, access and notices" width="420" />
<img src="prints/checkout.png" alt="Order waiting for a simulated Pix" width="420" />

## Features

- Catalog with search, category filter and product pages, including certifications
- Sign-up, login and an account with personal data, email and password change, and notice choices
- On-site notifications about orders and favorites
- Interface in English and Portuguese, with light and dark themes
- Home page with a garden that grows with the habits a person picks
- Simulated store: favorites, cart, address, shipping, Pix, card, PayPal, boleto, receipt and order tracking
- Admin panel for orders, products, stock, categories, brands and certificates
- EcoScan: identifies the material in a photo and explains its sustainability
- Sustainability chat for signed-in users

### The simulated store

Sign in with the demo account (`john@customer.com`, password from `SEED_USER_PASSWORD`) and buy a product of the EcoShop brand. The account already has made-up orders, favorites and addresses.

| Part | What is real | What is made up |
|---|---|---|
| Stock | Taken together with the order; the last unit is sold once | |
| Order | Prices calculated on the server, 30 minutes to pay, cancellation that returns the stock | The delivery: you simulate shipping and arrival |
| Payment | Attempts, declines and retries are recorded | The Pix and boleto codes and the PayPal account |
| Card | | Only four public test numbers are accepted; any other is refused and never stored |
| Address | | Generated, with a postal code that does not exist |
| Receipt | The values of the order | The document, which says it is a simulation with no fiscal value |

The reasons are in [ADR-0025](docs/architecture/adr/0025-simulated-store-for-own-brand.md).

### The demo

[The demo](https://maria-brito15.github.io/ecoshop-nextjs/) has every feature and opens without installing anything. It runs on GitHub Pages, which is free but only serves files: hosting the API, PostgreSQL and Redis would cost money. So the API and the database run inside the visitor's browser.

- The pages, API routes, rules, migrations and sample data are the same as in the app.
- Redis, the photo folder, EcoScan and the chat are replaced. EcoScan and the chat give example answers, labeled as such.
- What each person does stays in their own browser.

`npm run demo:build` creates the site in `.demo/out`. The reasons are in [ADR-0026](docs/architecture/adr/0026-static-demo-running-the-api-in-the-browser.md).

## Tech stack

| Layer | Choice |
|---|---|
| Site | Astro 7 with React 19 |
| API | Next.js 15 |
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
npm run seed:admin   # creates the administrator
npm run seed:store   # creates the store products
npm run dev          # API, on port 3001

# in another terminal
npm ci --prefix web && npm run dev:web   # site, on port 3000
```

**On a server:** use `docker-compose.prod.yml`. After creating the administrator, run `docker compose -f docker-compose.prod.yml --profile bootstrap run --rm seed-store` once; without it the store is empty. More details in [`docs/guides/run-and-test.md`](docs/guides/run-and-test.md).

## Project structure

```
web/            # site (Astro and React)
app/            # API routes
services/       # business rules
lib/            # shared code
prisma/         # data model, migrations and seed data
tests/          # tests
demo/           # static version for GitHub Pages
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
npm run check --prefix web && npm run build --prefix web
```

`npm test` needs PostgreSQL and Redis. Use a separate database, since the tests create users.

## Limitations

Status verified on 2027-01-01, requirement by requirement in [`docs/capabilities/`](docs/capabilities/README.md):

- Of 233 integration tests, 232 pass and 1 is skipped.
- Only the demo is online. The full version needs a server for the API, PostgreSQL and Redis.
- The real Azure Custom Vision and Gemini integrations have not been tested.
- The store has no coupons, reviews or returns, and buying requires an account.

## License

Portfolio project. Free to use as a reference.

---

Developed by [Duda P. Brito](https://dudabrito.netlify.app/)

If this project helped you, [buy me a coffee on Ko-fi](https://ko-fi.com/dudapbrt) ☕
