// Static build of web/ for GitHub Pages. demo/build.mjs copies it to .demo/web.
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));

/** Islands get the runtime that rewrites addresses; the runtime itself gets React's. */
const addresses = {
  name: "demo-addresses",
  enforce: "pre",
  resolveId(source, importer) {
    if (source === "react/jsx-runtime" && importer?.startsWith(at("./src/"))) return at("../demo/jsx-runtime.tsx");
  },
};

const MODULES = {
  "@prisma/client": "../generated/client.ts",
  "next/server": "../demo/next-server.ts",
  "next/headers": "../demo/next-server.ts",
  "node:crypto": "../demo/crypto.ts",
  path: "../demo/path.ts",
  redis: "../demo/redis.ts",
  "next/link": "./src/shims/next-link.tsx",
  "next/navigation": "./src/shims/next-navigation.ts",
  "next/image": "./src/shims/next-image.tsx",
};

export default defineConfig({
  output: "static",
  base: process.env.DEMO_BASE,
  trailingSlash: "always",
  outDir: process.env.DEMO_OUT,
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    plugins: [addresses, tailwindcss()],
    // Without this, Vite replaces process.env with an empty object.
    define: { "process.env": "globalThis.process.env", "process.env.NODE_ENV": '"production"' },
    build: { chunkSizeWarningLimit: 5000 },
    resolve: {
      dedupe: ["react", "react-dom", "jose"],
      alias: [
        { find: /^@shared\//, replacement: at("../") },
        { find: /^@\//, replacement: at("../") },
        ...Object.entries(MODULES).map(([name, file]) => ({ find: new RegExp(`^${name}$`), replacement: at(file) })),
      ],
    },
  },
});
