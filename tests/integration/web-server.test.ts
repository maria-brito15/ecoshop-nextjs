/**
 * Public Astro server (spec 017): what it adds in front of the API.
 *
 * The proxy runs against a real local HTTP server standing in for the API. The pages
 * themselves are covered by the Playwright suite in `web/e2e`.
 */
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { securityHeaders } from "@/config/security-headers.mjs";
import nextConfig from "@/next.config";

let api: Server;
let received: { headers: IncomingHttpHeaders; url?: string; body: string };
let proxy: (request: Request, client: string | undefined) => Promise<Response>;

before(async () => {
  api = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      received = { headers: req.headers, url: req.url, body };
      res.writeHead(req.url === "/api/redirect" ? 307 : 200, {
        "set-cookie": ["token=a; HttpOnly", "refresh=b; HttpOnly"],
        ...(req.url === "/api/redirect" ? { location: "http://0.0.0.0:3001/profile?tab=x" } : {}),
      });
      res.end("ok");
    });
  });
  await new Promise<void>((resolve) => api.listen(0, "127.0.0.1", resolve));
  process.env.API_INTERNAL_URL = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;
  ({ proxy } = await import("@/web/src/lib/proxy"));
});

after(() => void api.close());

test("REQ-OPS-26: the proxy forwards path, query, body and every cookie", async () => {
  const res = await proxy(
    new Request("http://shop.test/api/auth?x=1", { method: "POST", body: "payload" }),
    "10.0.0.5",
  );
  assert.equal(received.url, "/api/auth?x=1");
  assert.equal(received.body, "payload");
  assert.deepEqual(res.headers.getSetCookie(), ["token=a; HttpOnly", "refresh=b; HttpOnly"]);
});

test("REQ-OPS-16: the proxy appends the address it saw to x-forwarded-for", async () => {
  await proxy(new Request("http://shop.test/api/x", { headers: { "x-forwarded-for": "9.9.9.9" } }), "10.0.0.5");
  assert.equal(received.headers["x-forwarded-for"], "9.9.9.9, 10.0.0.5");
});

test("REQ-OPS-26: behind HTTPS, the API still learns the public protocol", async () => {
  await proxy(new Request("http://shop.test/api/x", { headers: { "x-forwarded-proto": "https" } }), "10.0.0.5");
  assert.equal(received.headers["x-forwarded-proto"], "https");
});

test("REQ-OPS-26: a redirect from the API never exposes its internal address", async () => {
  const res = await proxy(new Request("http://shop.test/api/redirect"), "10.0.0.5");
  assert.equal(res.status, 307);
  assert.equal(res.headers.get("location"), "/profile?tab=x");
});

test("REQ-OPS-12: pages and API share one list of security headers", async () => {
  const rules = await nextConfig.headers!();
  assert.deepEqual(rules[0].headers, securityHeaders());
});
