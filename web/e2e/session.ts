import { SignJWT } from "jose";

/**
 * Signs an access token the same way the API does (HS256, JWT_SECRET), so the
 * guard tests do not depend on the database. The stack under test must use the
 * same JWT_SECRET as this process.
 */
export async function accessToken(type: "ADMIN" | "CUSTOMER" | "BRAND"): Promise<string> {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET must be set to run the e2e tests");
  return new SignJWT({ id: 1, email: `${type.toLowerCase()}@ecoshop.test`, type })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("5m")
    .sign(new TextEncoder().encode(secret));
}
