// Page guard (spec 017, REQ-AUTZ-09; ADR-0024). Mirrors middleware.ts of the API for page
// rules only. It is a UX filter: the API handlers still decide access (ADR-0017).
import { ROUTE_RULES } from "@shared/config/protected-routes";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@shared/lib/auth/constants";
import { verifyAccessToken } from "@shared/lib/auth/verify";

const PAGE_RULES = ROUTE_RULES.filter((r) => r.responseType === "page");

export interface GuardInput {
  pathname: string;
  search: string;
  cookie: (name: string) => string | undefined;
}

/** Returns the redirect target, or null when the page may render. */
export async function guardPage({ pathname, search, cookie }: GuardInput): Promise<string | null> {
  const rule = PAGE_RULES.find((r) => pathname.startsWith(r.prefix));
  if (!rule) return null;

  const token = cookie(ACCESS_COOKIE);
  const payload = token ? await verifyAccessToken(token) : null;

  if (!payload) {
    // Expired access with a refresh token: renew and come back (ADR-0021).
    if (cookie(REFRESH_COOKIE)) {
      return `/api/auth/refresh?next=${encodeURIComponent(pathname + search)}`;
    }
    return `/sign-in?next=${encodeURIComponent(pathname)}`;
  }

  if (rule.level === "admin" && payload.type !== "ADMIN") return "/";
  return null;
}
