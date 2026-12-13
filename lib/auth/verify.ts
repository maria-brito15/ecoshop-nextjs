// lib/auth/verify.ts

/**
 * Access-token verification with no framework imports (only `jose`), so both the
 * Next.js API and the Astro page guard (ADR-0024) use the same rule. ADR-0021.
 *
 * Keep the imports relative and framework-free: `web/` loads this file through a
 * Vite alias, where the `@/` alias and `next/*` do not exist.
 */

import { jwtVerify } from "jose";
import type { JwtPayload } from "../../types/auth";

function getSecret(): Uint8Array {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    throw new Error(
      "[lib/auth] JWT_SECRET is not set. Configure the environment variable.",
    );
  }
  return new TextEncoder().encode(JWT_SECRET);
}

/** Exported for the signer in `jwt.ts`, so both sides read the same secret. */
export { getSecret };

/**
 * Validates an access JWT (signature, expiry, format) and the required fields
 * (id, email, type). Returns the payload, or null for any invalid token.
 */
export async function verifyAccessToken(
  token: string,
): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const typedPayload = payload as unknown as JwtPayload;
    if (typedPayload.id && typedPayload.email && typedPayload.type) {
      return typedPayload;
    }
    return null;
  } catch {
    // Any error (invalid signature, expired token, malformed)
    return null;
  }
}
