/**
 * Safe operation (spec 008): delivery configuration versioned in the repository.
 *
 * Static tests: they read the compose file, Dockerfile, workflow and deploy script. What
 * requires Docker or a server (actually starting, actually rolling back) runs in CI or is
 * recorded as manual verification in `docs/capabilities/operations/status.md`.
 */
import { closeConnections } from "./helpers";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import nextConfig from "@/next.config";

after(closeConnections);

/** File text without the comment lines (a comment may cite `:-` or ports on purpose). */
function withoutComments(file: string): string {
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");
}

const COMPOSE_BASE = withoutComments("docker-compose.yml");
const COMPOSE_DEV = withoutComments("docker-compose.override.yml");
const COMPOSE_PROD = withoutComments("docker-compose.prod.yml");
const CI = withoutComments(".github/workflows/ci.yml");
const DEPLOY = withoutComments("scripts/deploy/deploy.sh");

// ---------------------------------------------------------------------------
// REQ-OPS-07, 08, 11: compose
// ---------------------------------------------------------------------------

test("REQ-OPS-07: no compose has a default value (`:-`) for a secret or a fixed password", () => {
  const secretWithDefault = /\$\{[A-Z_]*(SECRET|PASSWORD|KEY)[A-Z_]*:-/;
  for (const [name, text] of [
    ["docker-compose.yml", COMPOSE_BASE],
    ["docker-compose.override.yml", COMPOSE_DEV],
    ["docker-compose.prod.yml", COMPOSE_PROD],
  ]) {
    assert.doesNotMatch(text, secretWithDefault, `${name} has a secret with a default value`);
    assert.doesNotMatch(text, /supersecretkey/i, name);
    assert.doesNotMatch(text, /POSTGRES_PASSWORD:\s*ecoshop/, name);
    assert.doesNotMatch(text, /ecoshop:ecoshop@/, name);
  }
});

test("REQ-OPS-07: a missing required secret blocks startup and names the variable", () => {
  const required = ["JWT_SECRET", "POSTGRES_PASSWORD", "REDIS_PASSWORD", "ADMIN_PASSWORD"];
  for (const variable of required) {
    const requires = new RegExp(`\\$\\{${variable}:\\?[^}]+\\}`);
    assert.match(COMPOSE_BASE, requires, `docker-compose.yml: ${variable}`);
    assert.match(COMPOSE_PROD, requires, `docker-compose.prod.yml: ${variable}`);
  }
  assert.match(COMPOSE_DEV, /\$\{SEED_USER_PASSWORD:\?[^}]+\}/);
});

test("REQ-OPS-08: the base and publishing composes do not publish the Postgres or Redis ports", () => {
  for (const text of [COMPOSE_BASE, COMPOSE_PROD]) {
    assert.doesNotMatch(text, /(5432|6379):(5432|6379)/);
  }
});

test("REQ-OPS-08: publishing the database and Redis ports is a development opt-in, only on 127.0.0.1", () => {
  assert.match(COMPOSE_DEV, /"127\.0\.0\.1:5432:5432"/);
  assert.match(COMPOSE_DEV, /"127\.0\.0\.1:6379:6379"/);
});

test("REQ-OPS-11: the publishing compose uses a GHCR image (no build) and does not run the demo seed", () => {
  assert.doesNotMatch(COMPOSE_PROD, /^\s*build:/m);
  assert.match(COMPOSE_PROD, /image:\s*\$\{ECOSHOP_IMAGE:\?[^}]+\}:\$\{APP_TAG:\?[^}]+\}\s*$/m);
  assert.match(COMPOSE_PROD, /\$\{ECOSHOP_IMAGE:\?[^}]+\}:\$\{APP_TAG:\?[^}]+\}-migrator/);
  assert.doesNotMatch(COMPOSE_PROD, /prisma\/seed\.ts/);
});

test("REQ-OPS-11: in the publishing compose the app only listens on 127.0.0.1 and the seed-admin only runs on demand", () => {
  assert.match(COMPOSE_PROD, /"127\.0\.0\.1:3000:3000"/);
  assert.match(COMPOSE_PROD, /seed-admin:[\s\S]*?profiles:\s*\["bootstrap"\]/);
});

test("REQ-OPS-11: CI publishes the migration image and the deploy uses the versioned files", () => {
  assert.match(CI, /target:\s*migrator/);
  assert.match(CI, /docker-compose\.prod\.yml/);
  assert.match(CI, /scripts\/deploy\/deploy\.sh/);
});

// ---------------------------------------------------------------------------
// REQ-OPS-10: deploy
// ---------------------------------------------------------------------------

test("REQ-OPS-10: the deploy script aborts on any failure and requires the tag", () => {
  assert.match(readFileSync("scripts/deploy/deploy.sh", "utf8"), /^#!\/bin\/sh/);
  assert.match(DEPLOY, /^set -eu$/m);
  assert.match(DEPLOY, /APP_TAG:\?/);
});

test("REQ-OPS-10: the script applies migrations before starting the app, checks health and only then rolls back", () => {
  const migrate = DEPLOY.indexOf("run --rm migrate");
  const start = DEPLOY.indexOf("up -d --no-deps app");
  const health = DEPLOY.indexOf("curl ");
  const revert = DEPLOY.lastIndexOf("up -d --no-deps app");
  assert.match(DEPLOY, /HEALTH_URL=http:\/\/127\.0\.0\.1:3000\/api\/health/);
  assert.ok(migrate >= 0 && start >= 0 && health >= 0, "script steps are missing");
  assert.ok(migrate < start, "migrations must run before starting the app");
  assert.ok(start < health, "health is checked after starting the app");
  assert.ok(revert > health, "the rollback comes after the health check");
  assert.match(DEPLOY, /APP_TAG="\$PREVIOUS_TAG"/);
  assert.match(DEPLOY, /exit 1/);
});

test("REQ-OPS-10: the deploy job uses native ssh/scp with a verified host, no third-party action", () => {
  assert.doesNotMatch(CI, /appleboy/);
  assert.match(CI, /SSH_KNOWN_HOSTS/);
  assert.match(CI, /\bscp\b/);
  assert.match(CI, /StrictHostKeyChecking=yes/);
});

// ---------------------------------------------------------------------------
// REQ-OPS-12: security headers
// ---------------------------------------------------------------------------

/** Runs `fn` with `NODE_ENV` changed and restores it at the end. */
async function withNodeEnv(value: string, fn: () => Promise<void>) {
  const env = process.env as Record<string, string | undefined>;
  const previous = env.NODE_ENV;
  env.NODE_ENV = value;
  try {
    await fn();
  } finally {
    if (previous === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = previous;
  }
}

async function headersForAllRoutes(): Promise<Record<string, string>> {
  assert.ok(nextConfig.headers, "next.config.ts does not define headers()");
  const rules = await nextConfig.headers();
  const rule = rules.find((r) => r.source === "/:path*");
  assert.ok(rule, "missing a headers rule for /:path*");
  return Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
}

test("REQ-OPS-12: every route gets nosniff, X-Frame-Options, Referrer-Policy and Permissions-Policy", async () => {
  const h = await headersForAllRoutes();
  assert.equal(h["X-Content-Type-Options"], "nosniff");
  assert.equal(h["X-Frame-Options"], "DENY");
  assert.equal(h["Referrer-Policy"], "strict-origin-when-cross-origin");
  assert.equal(h["Permissions-Policy"], "camera=(), microphone=(), geolocation=()");
});

test("REQ-OPS-12: Strict-Transport-Security only in production, short and without includeSubDomains/preload", async () => {
  await withNodeEnv("development", async () => {
    assert.equal((await headersForAllRoutes())["Strict-Transport-Security"], undefined);
  });
  await withNodeEnv("production", async () => {
    assert.equal((await headersForAllRoutes())["Strict-Transport-Security"], "max-age=300");
  });
});

// ---------------------------------------------------------------------------
// REQ-OPS-13: digests and Dependabot
// ---------------------------------------------------------------------------

test("REQ-OPS-13: every base image (Dockerfile and compose) is pinned by digest", () => {
  const froms = withoutComments("Dockerfile").match(/^FROM\s+\S+/gm) ?? [];
  assert.ok(froms.length >= 4, "expected the 4 Dockerfile stages");
  for (const from of froms) assert.match(from, /@sha256:[0-9a-f]{64}/, from);

  for (const text of [COMPOSE_BASE, COMPOSE_PROD]) {
    // The application's own image (a variable) is identified by commit tag, not by digest.
    const images = (text.match(/^\s*image:\s*\S+/gm) ?? []).filter((l) => !l.includes("${"));
    assert.ok(images.length >= 2, "expected postgres and redis");
    for (const image of images) assert.match(image, /@sha256:[0-9a-f]{64}/, image);
  }
});

test("REQ-OPS-13: Dependabot updates Docker images, compose and actions", () => {
  const dependabot = readFileSync(".github/dependabot.yml", "utf8");
  for (const ecosystem of ["docker", "docker-compose", "github-actions"]) {
    assert.match(dependabot, new RegExp(`package-ecosystem:\\s*"?${ecosystem}"?`), ecosystem);
  }
});

// ---------------------------------------------------------------------------
// REQ-OPS-26, 27: two servers, one public origin (spec 017, ADR-0024)
// ---------------------------------------------------------------------------

/** Text of one service block (from its name to the next key at the same indentation). */
function service(compose: string, name: string): string {
  const found = new RegExp(`^  ${name}:\\n((?:    .*\\n|\\s*\\n)*)`, "m").exec(compose);
  assert.ok(found, `service ${name} not found`);
  return found[1];
}

test("REQ-OPS-26: only the Astro server publishes a port; the API is internal", () => {
  for (const [name, text] of [["base", COMPOSE_BASE], ["prod", COMPOSE_PROD]] as const) {
    assert.match(service(text, "web"), /ports:\n\s+- "(127\.0\.0\.1:)?3000:3000"/, name);
    assert.doesNotMatch(service(text, "app"), /^\s+ports:/m, `${name}: the API must not publish a port`);
    assert.match(service(text, "web"), /API_INTERNAL_URL: http:\/\/app:3001/, name);
  }
});

test("REQ-OPS-16: in production the API counts two proxies (the reverse proxy and Astro)", () => {
  assert.match(service(COMPOSE_PROD, "app"), /TRUST_PROXY_HOPS: \$\{TRUST_PROXY_HOPS:-2\}/);
  assert.match(service(COMPOSE_BASE, "app"), /TRUST_PROXY_HOPS: \$\{TRUST_PROXY_HOPS:-1\}/);
});

test("REQ-OPS-27: the image, CI and deploy cover both servers", () => {
  assert.match(withoutComments("Dockerfile"), /^FROM \S+ AS web$/m);
  assert.match(service(COMPOSE_PROD, "web"), /\$\{APP_TAG:\?[^}]+\}-web/);
  assert.match(CI, /target:\s*web\b/);
  assert.match(CI, /npm run build --prefix web/);
  assert.match(DEPLOY, /pull app web migrate/);
  assert.equal(DEPLOY.match(/up -d --no-deps app web/g)?.length, 2, "start and rollback swap both");
});
