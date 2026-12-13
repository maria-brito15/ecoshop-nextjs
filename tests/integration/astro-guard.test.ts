/**
 * Spec 017 (ADR-0024): the Astro page guard verifies the access JWT with a module that
 * has no Next.js imports. It must accept exactly the tokens the API issues.
 * No database or Redis needed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { signToken, verifyToken } from "@/lib/auth";
import { verifyAccessToken } from "@/lib/auth/verify";

process.env.JWT_SECRET ??= "test-secret-at-least-32-characters-long";

const identity = { id: 1, email: "admin@ecoshop.test", type: "ADMIN" as const };
const secret = () => new TextEncoder().encode(process.env.JWT_SECRET);

test("REQ-AUTZ-09: the framework-free verify accepts a token issued by the API", async () => {
  const token = await signToken(identity);
  const payload = await verifyAccessToken(token);
  assert.equal(payload?.id, 1);
  assert.equal(payload?.type, "ADMIN");
  assert.deepEqual(payload, await verifyToken(token));
});

test("REQ-AUTZ-09: the framework-free verify rejects tampered, expired and incomplete tokens", async () => {
  const token = await signToken(identity);
  assert.equal(await verifyAccessToken(token.slice(0, -2) + "xx"), null);
  const expired = await new SignJWT({ ...identity })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(Math.floor(Date.now() / 1000) - 10)
    .sign(secret());
  assert.equal(await verifyAccessToken(expired), null);
  const incomplete = await new SignJWT({ id: 1 })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1m")
    .sign(secret());
  assert.equal(await verifyAccessToken(incomplete), null);
  assert.equal(await verifyAccessToken("not-a-jwt"), null);
});
