// Astro frontend (ADR-0024): public server on :3000; Next.js is the internal API on :3001.
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  server: { port: 3000, host: true },
  // Every form goes to the API, which relies on SameSite=lax cookies, as before this server
  // existed. Astro's own check compares Origin with its internal http:// address, so behind an
  // HTTPS reverse proxy it would reject photo uploads.
  security: { checkOrigin: false },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      // Files outside web/ (shared hooks, JWT verify) use the copies installed here.
      dedupe: ["react", "react-dom", "jose"],
      alias: {
        // Shared, framework-free modules of the API project (route rules, pure JWT verify).
        "@shared": fileURLToPath(new URL("../", import.meta.url)),
        // The islands keep the API project's imports: "@/" is the repo root (hooks, types),
        // and next/* resolve to small stand-ins (src/shims).
        "@/": fileURLToPath(new URL("../", import.meta.url)),
        "next/link": fileURLToPath(new URL("./src/shims/next-link.tsx", import.meta.url)),
        "next/navigation": fileURLToPath(new URL("./src/shims/next-navigation.ts", import.meta.url)),
        "next/image": fileURLToPath(new URL("./src/shims/next-image.tsx", import.meta.url)),
      },
    },
  },
});
