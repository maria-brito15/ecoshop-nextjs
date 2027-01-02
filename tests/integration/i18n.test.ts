/** Interface in two languages (spec 022, ADR-0027). Reads the source: no database nor Redis. */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { LANGUAGES, namesInCatalog, pickLanguage, setLanguageSource, t } from "@/web/src/i18n";
import { PT, PT_CATALOG } from "@/web/src/i18n/pt";
import { DEMO_PT } from "@/demo/web/pt";

const filesIn = (dir: string) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.(tsx?|astro)$/.test(f) && !f.startsWith("i18n"))
    .map((f) => path.join(dir, f));

/** Same in both languages. */
const SAME = new Set(["EcoScan", "Pix", "PayPal", "Boleto", ...Object.values(LANGUAGES)]);

function missing(dir: string, dictionary: Record<string, string>): string[] {
  return filesIn(dir).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*")/g)]
      .map((m) => JSON.parse(m[1]) as string)
      .filter((text) => !dictionary[text] && !SAME.has(text))
      .map((text) => `${file}: ${text}`),
  );
}

test("REQ-CONT-11: every text of the interface has a Portuguese translation", () => {
  assert.deepEqual(missing("web/src", PT), []);
  assert.deepEqual(missing("demo/web", { ...PT, ...DEMO_PT }), []);
});

test("REQ-CONT-11: the sample catalog and the notices of the API have a translation", () => {
  const seeds = ["prisma/seed.ts", "prisma/seed-store.ts"].map((f) => readFileSync(f, "utf8")).join("\n");
  const descriptions = [...seeds.matchAll(/description:\s*("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string);
  assert.ok(descriptions.length > 20, "the seed is read");
  assert.deepEqual(descriptions.filter((d) => !PT[d]), []);
});

test("REQ-CONT-11: a translation keeps the values of the original", () => {
  const values = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const [text, translated] of Object.entries({ ...PT, ...DEMO_PT })) assert.deepEqual(values(translated), values(text), text);
});

test("REQ-CONT-09: the choice of the person comes first, then the browser, then English", () => {
  assert.equal(pickLanguage("en", "pt-BR,pt;q=0.9"), "en");
  assert.equal(pickLanguage(undefined, "pt-BR,pt;q=0.9,en;q=0.8"), "pt");
  assert.equal(pickLanguage("xx", "en-US,pt;q=0.5"), "en");
  assert.equal(pickLanguage(undefined, null), "en");
});

test("REQ-CONT-09, REQ-CAT-13: texts and search follow the language; unknown text stays as it is", (ctx) => {
  ctx.after(() => setLanguageSource(() => "en"));
  setLanguageSource(() => "pt");
  assert.equal(t("Only {stock} left", { stock: 3 }), "Restam só 3");
  assert.equal(t("A name an admin typed"), "A name an admin typed");
  assert.ok(namesInCatalog("xampu").includes("Rosemary Solid Shampoo"));
  assert.deepEqual(namesInCatalog("xa"), []);
  setLanguageSource(() => "en");
  assert.equal(t("Only {stock} left", { stock: 3 }), "Only 3 left");
  assert.deepEqual(namesInCatalog("xampu"), []);
  assert.ok(Object.keys(PT_CATALOG).length > 0);
});
