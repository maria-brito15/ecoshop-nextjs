// Replaces lib/db.ts when the app's suite runs over the demo's database (npm run demo:test).
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PrismaClient } from "@prisma/client";
import { PrismaPGlite } from "pglite-prisma-adapter";

/** Each test file gets an empty database on its first query, and none if it makes no query. */
async function connect() {
  const pg = await PGlite.create();
  for (const name of readdirSync("prisma/migrations").filter((n) => !n.includes(".")).sort()) {
    await pg.exec(readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8"));
  }
  await pg.refreshArrayTypes();
  // Until it closes, PGlite keeps a process exit code that makes the test file fail.
  return Object.assign(await new PrismaPGlite(pg).connect(), { dispose: () => pg.close() });
}

export const prisma = new PrismaClient({ adapter: { provider: "postgres", adapterName: "demo-pglite", connect } });
