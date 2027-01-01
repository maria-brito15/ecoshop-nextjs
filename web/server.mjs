// Public server (ADR-0024): the built Astro app plus the security headers (REQ-OPS-12).
// Prerendered pages are sent as files and never reach the Astro middleware, so the
// headers are set here, before any handler runs.
import { createServer } from "node:http";
import { securityHeaders } from "../config/security-headers.mjs";

process.env.ASTRO_NODE_AUTOSTART = "disabled";
const { handler } = await import("./dist/server/entry.mjs");

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";
const headers = securityHeaders();

const server = createServer((req, res) => {
  for (const { key, value } of headers) res.setHeader(key, value);
  handler(req, res);
});

server.listen(port, host, () => console.log(`EcoShop on http://${host}:${port}`));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
  });
}
