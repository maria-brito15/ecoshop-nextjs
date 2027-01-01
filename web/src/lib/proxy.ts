// Same-origin proxy to the internal Next.js API (spec 017, REQ-OPS-26; ADR-0024).
const API_ORIGIN = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3001";
const TIMEOUT_MS = Number(process.env.API_PROXY_TIMEOUT_MS ?? 30_000);

/** Paths served by the API process: the routes and the uploaded photos. */
export function isProxied(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/") || pathname.startsWith("/data_photos/");
}

// Hop-by-hop headers must not be forwarded (RFC 9110 §7.6.1).
const HOP = ["connection", "keep-alive", "transfer-encoding", "upgrade", "proxy-connection", "te", "trailer"];

/** Redirects to the API's own origin become local paths; any other target is left as is. */
function publicLocation(location: string): string {
  const to = new URL(location, API_ORIGIN);
  const internal = [new URL(API_ORIGIN).port, "3001"].includes(to.port);
  return internal ? to.pathname + to.search + to.hash : location;
}

export async function proxy(request: Request, clientAddress: string | undefined): Promise<Response> {
  const url = new URL(request.url);
  const target = new URL(url.pathname + url.search, API_ORIGIN);

  const headers = new Headers(request.headers);
  for (const h of HOP) headers.delete(h);
  headers.set("host", url.host);
  // A reverse proxy in front of this server already knows the public host and protocol.
  if (!headers.has("x-forwarded-host")) headers.set("x-forwarded-host", url.host);
  if (!headers.has("x-forwarded-proto")) headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
  if (clientAddress) {
    const prior = request.headers.get("x-forwarded-for");
    headers.set("x-forwarded-for", prior ? `${prior}, ${clientAddress}` : clientAddress);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method);
  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // Required by undici to stream a request body.
      ...(hasBody ? { duplex: "half" } : {}),
    } as RequestInit);

    const out = new Headers(upstream.headers);
    for (const h of HOP) out.delete(h);
    // fetch already decoded the body; the original length/encoding no longer apply.
    out.delete("content-encoding");
    out.delete("content-length");
    // The API builds absolute redirects from its internal address; the browser only knows ours.
    const location = out.get("location");
    if (location) out.set("location", publicLocation(location));
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
  } catch {
    return Response.json({ error: "Service unavailable" }, { status: 502 });
  }
}
