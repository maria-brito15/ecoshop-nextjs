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
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        // Shared, framework-free modules of the API project (route rules, pure JWT verify).
        "@shared": fileURLToPath(new URL("../", import.meta.url)),
      },
    },
  },
});
