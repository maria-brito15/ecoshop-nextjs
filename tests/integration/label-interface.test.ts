/**
 * Label interface (spec 018): the material a product leads with, and what the pages
 * must not say. Static checks on the sources; the layout is checked in the browser.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { materialOf, scannedMaterial } from "@/web/src/lib/material";

const ROOT = join(process.cwd(), "web/src");

const sources = (readdirSync(ROOT, { recursive: true }) as string[])
  .filter((f) => /\.(tsx?|astro|css)$/.test(f))
  .map((file) => ({ file, text: readFileSync(join(ROOT, file), "utf8") }));

const source = (name: string) => {
  const found = sources.filter((s) => s.file.endsWith(name));
  assert.equal(found.length, 1, `${name} should exist once`);
  return found[0].text;
};

test("REQ-CAT-12: the material comes from the product's own text", () => {
  const cases: [string, string, string, string][] = [
    ["Organic Basic T-Shirt", "100% organic cotton, natural dyeing.", "Made of", "100% organic cotton"],
    ["Recycled Jeans", "Made from scraps and plastic taken from the ocean.", "Made of", "Scraps and ocean plastic"],
    ["Vegan Leather Sneakers", "Stylish, durable and made from pineapple peel.", "Made of", "Pineapple peel"],
    ["Rosemary Solid Shampoo", "Lasts up to 60 washes. Zero plastic.", "Made with", "Rosemary"],
    ["Wooden Desk Organizer", "Minimalist design made with reforestation wood.", "Made of", "Reforestation wood"],
    ["Notebook", "Cover in recycled paper.", "Made of", "Recycled paper"],
  ];
  for (const [name, description, lead, label] of cases) {
    const material = materialOf({ name, description });
    assert.equal(material?.lead, lead, name);
    assert.equal(material?.label, label, name);
  }
});

test("REQ-CAT-12: a material is never guessed", () => {
  assert.equal(materialOf({ name: "Gift card", description: null }), null);
  assert.equal(materialOf({ name: "Solid soap", description: "No recycled plastic, zero glass." }), null);
  // The brand is called "Bamboo Home", but this product does not say it is bamboo.
  assert.equal(materialOf({ name: "Sustainable Fiber Cup", description: "Take your coffee anywhere." })?.label, "Fiber");
});

test("REQ-CAT-12: every swatch a rule uses exists in the styles", () => {
  const css = source("styles.css");
  const used = [...source("material.ts").matchAll(/swatch: "(\w+)"/g)].map((m) => m[1]);
  assert.ok(used.length > 10);
  for (const name of new Set([...used, "blank"])) assert.ok(css.includes(`.swatch-${name}`), name);
});

test("REQ-CONT-02, REQ-CONT-05: no number or claim without a source", () => {
  const banned = /2k\+|98%|0 CO₂|Illustrative|interest-free|★★|Verified Product|Secure|historyCount \* /i;
  for (const { file, text } of sources.filter((s) => s.file.endsWith(".tsx"))) {
    assert.doesNotMatch(text, banned, file);
  }
});

test("REQ-CONT-09: no emoji in the interface", () => {
  const emoji = /\p{Extended_Pictographic}/u;
  for (const { file, text } of sources) {
    const line = text.split("\n").find((l) => emoji.test(l.replace(/[©®™]/g, "")));
    assert.equal(line, undefined, file);
  }
});

test("REQ-CONT-09: no Portuguese outside the translations", () => {
  const words =
    /encontrado|Anterior\b|Novidades|Empresa\b|Conhecimento|Centro Educativo|Fundamentos|Consumidores|Decompositores|Pilares\b|Conceito|O Problema|Compra\b|Segura\b|Evitado|Membro desde|Vistos|Fazer login|Explorador|Continue explorando|Digitando|acerto|Incorreto|Correto!|Ver result|Papel\b|Vidro\b|Terrestre|Explore a\b|EcoScan IA/;
  for (const { file, text } of sources.filter((s) => s.file !== "i18n/pt.ts")) {
    const line = text.split("\n").find((l) => words.test(l));
    assert.equal(line, undefined, file);
  }
});

test("REQ-CONT-09: a scanned material is named in English", () => {
  assert.equal(scannedMaterial("plastico").label, "Plastic");
  assert.equal(scannedMaterial("papelao").label, "Cardboard");
  assert.equal(scannedMaterial("something_new").label, "Something new");
});
