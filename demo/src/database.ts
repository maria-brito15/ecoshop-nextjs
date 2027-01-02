// PostgreSQL compiled to WebAssembly (PGlite), with the app's own migrations and seed.
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { PrismaClient } from "@prisma/client";
import { MIGRATIONS } from "./migrations";
import { ROOT } from "./navigation";

const NAME = "ecoshop-demo";
let client: PrismaClient | undefined;

export function getPrisma(): PrismaClient {
  if (!client) throw new Error("The demo database is not open yet.");
  return client;
}

/** Only one tab may write to the stored database; another tab gets one in memory. */
function claimTab(): Promise<boolean> {
  if (!navigator.locks) return Promise.resolve(false);
  return new Promise((decide) => {
    // A page that is closing may still hold the lock for a moment.
    const signal = AbortSignal.timeout(2000);
    navigator.locks
      .request(NAME, { signal }, () => {
        decide(true);
        return new Promise<void>(() => {});
      })
      .catch(() => decide(false));
  });
}

async function download(file: string): Promise<Response> {
  const res = await fetch(`${ROOT}/engine/${file}`);
  if (!res.ok) throw new Error(`Could not download ${file} (${res.status})`);
  return res;
}
const compile = async (file: string) => WebAssembly.compile(await (await download(file)).arrayBuffer());

/** @returns false when another tab holds the stored database. */
export async function openDatabase(): Promise<boolean> {
  const [engine, creator, files, stored] = await Promise.all([
    compile("pglite.wasm"),
    compile("initdb.wasm"),
    download("pglite.data").then((r) => r.blob()),
    claimTab(),
  ]);
  const pg = await PGlite.create({
    dataDir: stored ? `idb://${NAME}` : undefined,
    pgliteWasmModule: engine,
    initdbWasmModule: creator,
    fsBundle: files,
  });

  // Written last: without it the previous load stopped halfway and starts over. A new version
  // of the migrations also starts over.
  const version = String(MIGRATIONS.length);
  const { rows } = await pg.query<{ found: string | null }>("SELECT to_regclass('demo_ready')::text AS found");
  const ready = rows[0].found !== null && (await pg.query<{ version: string }>("SELECT version FROM demo_ready")).rows[0]?.version === version;

  const write = pg.syncToFs.bind(pg);
  if (!ready) {
    pg.syncToFs = async () => {}; // one write at the end instead of hundreds
    await pg.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    for (const sql of MIGRATIONS) await pg.exec(sql);
    await pg.refreshArrayTypes();
  }
  client = new PrismaClient({ adapter: new PrismaPGlite(pg) });
  if (!ready) {
    const { seed } = await import("./seed");
    await seed();
    await pg.exec(`CREATE TABLE demo_ready (version text); INSERT INTO demo_ready VALUES ('${version}');`);
    pg.syncToFs = write;
    await write();
  }
  return stored;
}

/** The next page load starts again from the sample data. */
export async function forgetDatabase(): Promise<void> {
  await getPrisma().$executeRawUnsafe("DROP TABLE IF EXISTS demo_ready");
}
