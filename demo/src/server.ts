// The API in the browser: every request to /api goes to the app's own route handlers.
import { Buffer } from "buffer";
import { NextRequest, applyCookies, readCookie } from "./next-server";
import { appPath, go } from "./navigation";
import { ROUTES } from "./routes";

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

Object.assign(globalThis, { Buffer, global: globalThis });
// Prisma compares with SharedArrayBuffer, which browsers only expose to isolated pages.
globalThis.SharedArrayBuffer ??= class {} as unknown as SharedArrayBufferConstructor;
globalThis.process = {
  env: {
    // Public on purpose: it signs sessions that exist only in this browser.
    JWT_SECRET: "public-demo-value-with-no-access-to-anything",
    SEED_USER_PASSWORD: "ecoshop-demo",
  },
  cwd: () => "/",
} as unknown as NodeJS.Process;

let opening: Promise<void> | undefined;
function open(): Promise<void> {
  opening ??= (async () => {
    document.documentElement.dataset.demo = "opening";
    const { openDatabase } = await import("./database");
    document.documentElement.dataset.demo = (await openDatabase()) ? "ready" : "other-tab";
  })();
  opening.catch(() => {
    opening = undefined;
    document.documentElement.dataset.demo = "failed";
  });
  return opening;
}

function match(pathname: string) {
  const parts = pathname.replace(/\/$/, "").split("/");
  for (const [route, load] of ROUTES) {
    const pattern = route.split("/");
    if (pattern.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const fits = pattern.every((piece, i) => {
      if (!piece.startsWith("[")) return piece === parts[i];
      params[piece.slice(1, -1)] = decodeURIComponent(parts[i]);
      return true;
    });
    if (fits) return { load, params };
  }
  return null;
}

const failure = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } });

async function answer(req: NextRequest): Promise<Response> {
  await open();
  const { middleware } = await import("../middleware");
  const filtered: Response = await middleware(req as never);
  if (filtered.headers.get("x-middleware-next") !== "1") return filtered;

  const route = match(new URL(req.url).pathname);
  const handler = route && ((await route.load())[req.method] as Handler | undefined);
  if (!route || !handler) return failure(route ? 405 : 404, "Route not found");
  return handler(req, { params: Promise.resolve(route.params) });
}

export async function serve(url: URL, init?: RequestInit): Promise<Response> {
  try {
    const res = await answer(new NextRequest(url, init));
    applyCookies(res);
    return res;
  } catch (err) {
    console.error("[demo]", err);
    return failure(500, "The demo could not open its database in this browser. Reload the page.");
  }
}

/** Leaving while React is still attaching to the page makes it report an error. */
async function pageSettled(): Promise<void> {
  const limit = Date.now() + 1000;
  const pause = () => new Promise((resolve) => setTimeout(resolve, 50));
  do await pause();
  while (document.querySelector('astro-island[ssr][client="load"]') && Date.now() < limit);
  await pause();
}

/** The page rules of the app (web/src/lib/guard.ts), which a static host cannot apply. */
export async function guard(): Promise<void> {
  const { guardPage } = await import("../web/src/lib/guard");
  const pathname = appPath();
  const target = await guardPage({ pathname, search: "", cookie: readCookie });
  if (!target) return;
  await pageSettled();
  if (appPath() !== pathname) return;
  if (!target.startsWith("/api/")) return go(target);
  // An expired session: renew it, then open the page again.
  const res = await serve(new URL(target, location.origin));
  const next = res.headers.get("Location");
  if (next) go(new URL(next).pathname + new URL(next).search);
}
