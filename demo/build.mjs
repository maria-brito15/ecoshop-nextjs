// Builds the static demo in .demo/ and writes the site to .demo/out (npm run demo:build).
// The app is copied as it is. Only what needs a server is replaced, by the files in demo/.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, ".demo");
const base = process.env.DEMO_BASE ?? "/ecoshop-nextjs";
const env = { ...process.env, DEMO_BASE: base, ASTRO_TELEMETRY_DISABLED: "1" };
const to = (...parts) => join(target, ...parts);
const read = (file) => readFileSync(to(file), "utf8");
const copy = (from, file) => cpSync(join(root, from), to(file), { recursive: true });

/** Replaces a piece of text and fails if it is gone: when the app changes, the build says so. */
function replace(file, ...pairs) {
  let text = read(file);
  for (const [from, into] of pairs) {
    if (!text.includes(from)) throw new Error(`[demo] not found in ${file}: ${from}`);
    text = text.replaceAll(from, () => into);
  }
  writeFileSync(to(file), text);
}
const files = (folder) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(folder, e.name)) : [join(folder, e.name)]));

rmSync(target, { recursive: true, force: true });
mkdirSync(target);
for (const item of ["app", "config", "lib", "services", "types", "prisma", "middleware.ts"]) copy(item, item);
for (const item of ["src", "public", "package.json", "tsconfig.json"]) copy(`web/${item}`, `web/${item}`);
symlinkSync(join(root, "web/node_modules"), to("web/node_modules"), "dir");
copy("demo/src", "demo");
copy("demo/astro.config.mjs", "web/astro.config.mjs");

// Server pieces with a browser equivalent.
renameSync(to("demo/db.ts"), to("lib/db.ts"));
renameSync(to("demo/photo-storage.ts"), to("lib/media/photo-storage.ts"));
for (const name of ["azure-vision", "gemini-chat"]) renameSync(to(`demo/${name}.ts`), to(`lib/ai/providers/${name}.ts`));
copy("demo/web/next-navigation.ts", "web/src/shims/next-navigation.ts");
for (const name of ["middleware.ts", "lib/proxy.ts"]) rmSync(to("web/src", name));

const routes = files(to("app"))
  .filter((f) => f.endsWith("route.ts"))
  .map((f) => relative(to("app"), dirname(f)).split(sep).join("/"))
  // Fixed addresses first: /users/new must not match /users/[id].
  .sort((a, b) => a.split("[").length - b.split("[").length);
writeFileSync(
  to("demo/routes.ts"),
  `export const ROUTES: [string, () => Promise<Record<string, unknown>>][] = [\n${routes
    .map((r) => `  ["/${r}", () => import("../app/${r}/route")],`)
    .join("\n")}\n];\n`,
);

const migrations = readdirSync(to("prisma/migrations"))
  .filter((n) => existsSync(to("prisma/migrations", n, "migration.sql")))
  .sort()
  .map((n) => read(`prisma/migrations/${n}/migration.sql`));
writeFileSync(to("demo/migrations.ts"), `export const MIGRATIONS: string[] = ${JSON.stringify(migrations)};\n`);

// Prisma client for a runtime without Node, with the query compiler served as a file.
replace("prisma/schema.prisma", [
  'provider = "prisma-client-js"',
  'provider = "prisma-client"\n  output = "../generated"\n  runtime = "workerd"\n  moduleFormat = "esm"\n  importFileExtension = ""',
]);
execFileSync("npx", ["prisma", "generate", "--schema", to("prisma/schema.prisma")], {
  cwd: root,
  stdio: "inherit",
  env: { ...env, DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://unused" },
});
mkdirSync(to("web/public/engine"));
const compiler = files(to("generated")).find((f) => f.endsWith(".wasm"));
renameSync(compiler, to("web/public/engine/prisma.wasm"));
const client = read("generated/internal/class.ts");
const loader = /const \{ default: module \} = await import\("[^"]+\.wasm\?module"\)\s*return module/;
if (!loader.test(client)) throw new Error("[demo] the Prisma client loads its compiler in another way");
writeFileSync(
  to("generated/internal/class.ts"),
  client.replace(loader, "return WebAssembly.compile(await (await fetch(`${import.meta.env.BASE_URL.replace(/\\/(pt\\/)?$/, \"\")}/engine/prisma.wasm`)).arrayBuffer())"),
);
for (const name of ["pglite.wasm", "pglite.data", "initdb.wasm"]) copy(`node_modules/@electric-sql/pglite/dist/${name}`, `web/public/engine/${name}`);

// The seeds as functions, over the database of the page.
const seed = read("prisma/seed.ts");
writeFileSync(
  to("demo/seed.ts"),
  seed.slice(0, seed.lastIndexOf("\nmain()")).replace(/const connectionString[\s\S]*?const prisma = new PrismaClient\(\{ adapter \}\);/, 'import { prisma } from "@/lib/db";'),
);
replace(
  "demo/seed.ts",
  ['import { config } from "dotenv";\nconfig({ path: ".env.local" });', ""],
  ['import { PrismaPg } from "@prisma/adapter-pg";\nimport pg from "pg";', ""],
  ["import { PrismaClient, UserType }", "import { UserType }"],
  ['from "./seed-', 'from "../prisma/seed-'],
  ["async function main()", "export async function seed()"],
);
const store = read("prisma/seed-store.ts");
writeFileSync(to("prisma/seed-store.ts"), store.slice(0, store.indexOf("\nif (process.argv[1]")));
replace("prisma/seed-store.ts", ['import { PrismaPg } from "@prisma/adapter-pg";\nimport { PrismaClient }', "import type { PrismaClient }"]);

// Pages and islands.
copy("demo/web/islands", "web/src/islands");
copy("demo/web/pages", "web/src/pages");
for (const name of ["DemoHead.astro", "DemoStrip.astro"]) copy(`demo/web/${name}`, `web/src/layouts/${name}`);
rmSync(to("web/src/pages/orders/[id]"), { recursive: true });
rmSync(to("web/src/pages/products/[id].astro"));
for (const [page, title] of [["products/view", "Product"], ["orders/view", "Order"], ["orders/receipt", "Receipt"]]) {
  writeFileSync(
    to(`web/src/pages/${page}.astro`),
    `---\nimport Base from "../../layouts/Base.astro";\nimport Page from "../../islands/ById";\n---\n\n<Base title="${title}"><Page client:only="react" /></Base>\n`,
  );
}
replace(
  "web/src/layouts/Base.astro",
  ['import Footer from "./Footer.astro";', 'import Footer from "./Footer.astro";\nimport DemoHead from "./DemoHead.astro";\nimport DemoStrip from "./DemoStrip.astro";'],
  ["| EcoShop`", "| EcoShop (demo)`"],
  ['<script is:inline src="/theme.js"></script>', '<script is:inline src="/theme.js"></script>\n    <DemoHead />'],
  ["<Header client:load />", "<Header client:load />\n    <DemoStrip />"],
);
replace("web/src/islands/AiScanPage.tsx", ["The text beside this was written by AI, so", "That is a fixed example, not a reading of your photo, so"]);
replace("web/src/islands/parts/profile/dialogs.tsx", [
  'const CurrentPassword = () => <TextInput label="Current password" name="current" type="password" autoComplete="current-password" required />;',
  `const CurrentPassword = () => (
  <>
    <TextInput label="Current password" name="current" type="password" autoComplete="current-password" required />
    <p className="text-[var(--color-text-secondary)]">{t("The sample accounts start with the password ecoshop-demo.")}</p>
  </>
);`,
]);
const addImport = (file, line) => writeFileSync(to(file), `${line}\n${read(file)}`);
for (const name of ["CartPage", "CheckoutPage", "parts/store/BuyBox", "parts/store/client"]) {
  const ext = name.endsWith("client") ? "ts" : "tsx";
  replace(`web/src/islands/${name}.${ext}`, ["window.location.assign(", "go("]);
  addImport(`web/src/islands/${name}.${ext}`, `import { ${name.endsWith("client") ? "appPath, " : ""}go } from "@/demo/navigation";`);
}
// The page guard may already be on its way to sign-in when an API call answers 401.
replace("web/src/islands/parts/store/client.ts", ["  go(`/sign-in?next=${encodeURIComponent(window.location.pathname)}`);", "  if (appPath() !== \"/sign-in\") go(`/sign-in?next=${encodeURIComponent(appPath())}`);"]);
replace("web/src/islands/SignInPage.tsx", [
  'keep your profile.")}\n          </p>',
  'keep your profile.")}\n          </p>\n          <h2 className="mb-3 mt-8 text-2xl">{t("This is a demo, so skip the form")}</h2>\n          <DemoAccounts />\n          <p>{t("An account you create here exists only in this browser.")}</p>',
]);
addImport("web/src/islands/SignInPage.tsx", 'import DemoAccounts from "./DemoAccounts";');
writeFileSync(
  to("web/src/pages/ai-scan.astro"),
  read("web/src/pages/ai-scan.astro")
    .replace("import Base", 'import { t } from "../i18n";\nimport Base')
    .replace(
      /(<Base[^>]*>)/,
      '$1<p class="container-eco pt-5 text-lg"><strong>{t("Example results.")}</strong> {t("This demo has no vision model: your photo stays in the browser and nobody looks at it, so the result does not match it.")}</p>',
    ),
);

// Languages: one site for each, in / and in /pt, over the same database of the browser (ADR-0027).
copy("demo/web/pt.ts", "web/src/i18n/demo-pt.ts");
writeFileSync(to("web/src/i18n/pt.ts"), `import { DEMO_PT } from "./demo-pt";\n${read("web/src/i18n/pt.ts")}\nObject.assign(PT, DEMO_PT);\n`);
replace(
  "web/src/i18n/index.ts",
  ['typeof document !== "undefined" && document.documentElement.lang.startsWith("pt")', 'import.meta.env.BASE_URL.endsWith("/pt/")'],
  [
    "  window.location.reload();",
    `  const base = import.meta.env.BASE_URL.replace(/\\/$/, "");
  const root = base.replace(/\\/pt$/, "");
  window.location.assign((lang === "pt" ? \`\${root}/pt\` : root) + window.location.pathname.slice(base.length) + window.location.search);`,
  ],
);

/** Builds one site and points the addresses written in .astro files to its folder. */
function build(siteBase, out) {
  execFileSync(process.execPath, ["node_modules/astro/bin/astro.mjs", "build"], {
    cwd: to("web"),
    stdio: "inherit",
    env: { ...env, DEMO_BASE: siteBase, DEMO_OUT: to(out) },
  });
  for (const html of files(to(out)).filter((f) => f.endsWith(".html"))) {
    const text = readFileSync(html, "utf8").replace(/(\s(?:href|src)=")(\/[^"/][^"]*|\/)(?=")/g, (all, name, address) => {
      if (address.startsWith(`${siteBase}/`) || address === siteBase) return all;
      const [path, query] = address.split("?");
      return `${name}${siteBase}${path}${/\.\w+$/.test(path) || path.endsWith("/") ? "" : "/"}${query ? `?${query}` : ""}`;
    });
    writeFileSync(html, text);
  }
}
build(base, "out");
build(`${base}/pt`, "out/pt");
// The engine and the 404 page are the ones of the first site.
for (const name of ["engine", "404.html"]) rmSync(to("out/pt", name), { recursive: true });
writeFileSync(to("out/.nojekyll"), "");
console.log(`[demo] ready in ${relative(root, to("out"))}`);
