# EcoShop architecture (current view)

Description verified against the code in 2026-11 (see `docs/discovery/2026-11-baseline/02-arquitetura-atual.md` for the detail). Decisions: `docs/architecture/adr/`.

```mermaid
flowchart LR
  subgraph Browser
    P[React islands] --> H[Hooks useFetch/useMutation<br/>Map cache 30s]
  end
  subgraph Web[Astro - public server :3000]
    PG[Pages and page guard]
    PX[Proxy /api and photos]
  end
  subgraph Next[Next.js - internal API :3001]
    MW[Edge middleware] --> RH[Route Handlers app/api]
    RH --> AZ[Guards requireAuth/requireAdmin]
    RH --> SV[Services]
    SV --> CA[Cache lib/cache]
    RH --> AI[lib/ai]
    SV --> FS[(public/data_photos)]
  end
  Browser -->|GET pages| PG
  H -->|fetch /api| PX
  PX --> MW
  SV --> DB[(PostgreSQL)]
  CA --> RD[(Redis)]
  AI --> AZV[Azure Custom Vision]
  AI --> GEM[Gemini]
```

## Structural rules (Constitution, Art. V)
- Route Handler: parsing, validation (Zod), authorization, error mapping.
- Service: rules, persistence, cache.
- Adapters (`lib/ai/providers`, `lib/redis`): no business rules.
- Authorization per handler (ADR-0017); the page guard of the public server and the API middleware are first filters that read the same `config/protected-routes.ts`.
- Interface (ADR-0024): `web/` is a separate package. Home, about and education are built as static HTML; the other pages are shells with React islands that call the API.

## Effective authorization (per route)
Source of truth: `docs/capabilities/authorization/spec.md`.
