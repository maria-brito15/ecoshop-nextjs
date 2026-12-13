// Same-origin proxy to the internal Next.js API (spec 017, REQ-OPS-26; ADR-0024).
const API_ORIGIN = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3001";
const TIMEOUT_MS = Number(process.env.API_PROXY_TIMEOUT_MS ?? 30_000);

/** Paths served by the API process: the routes and the uploaded photos. */
export function isProxied(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/") || pathname.startsWith("/data_photos/");
}

// Hop-by-hop headers must not be forwarded (RFC 9110 §7.6.1).
const HOP = ["connection", "keep-alive", "transfer-encoding", "upgrade", "proxy-connection", "te", "trailer"];

export async function proxy(request: Request, clientAddress: string | undefined): Promise<Response> {
  const url = new URL(request.url);
  const target = new URL(url.pathname + url.search, API_ORIGIN);

  const headers = new Headers(request.headers);
  for (const h of HOP) headers.delete(h);
  headers.set("host", url.host);
  headers.set("x-forwarded-host", url.host);
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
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
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
  } catch {
    return Response.json({ error: "Service unavailable" }, { status: 502 });
  }
}
