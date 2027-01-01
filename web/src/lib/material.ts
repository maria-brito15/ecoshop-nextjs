// Spec 018 (REQ-CAT-12): which material a product tag leads with.
// The catalog has no material field, so the answer is read from the product's own
// name and description. When neither names a material, the result is null and the
// interface says so: a material is never guessed (Constitution, Art. XI).

export interface Material {
  /** How the label introduces it: an ingredient is not what the whole product is. */
  lead: "Made of" | "Made with";
  label: string;
  /** Suffix of the `.swatch-*` class in styles.css. */
  swatch: string;
}

interface Rule extends Material {
  test: RegExp;
}

// First match wins: the specific wording comes before the generic one.
const RULES: Rule[] = [
  { test: /scraps and plastic taken from the ocean/i, lead: "Made of", label: "Scraps and ocean plastic", swatch: "denim" },
  { test: /pineapple/i, lead: "Made of", label: "Pineapple peel", swatch: "pineapple" },
  { test: /100% organic cotton/i, lead: "Made of", label: "100% organic cotton", swatch: "cotton" },
  { test: /organic cotton/i, lead: "Made of", label: "Organic cotton", swatch: "cotton" },
  { test: /\bcotton\b/i, lead: "Made of", label: "Cotton", swatch: "cotton" },
  { test: /\b(linen|hemp|wool|jute)\b/i, lead: "Made of", label: "$1", swatch: "fiber" },
  { test: /\b(denim|jeans)\b/i, lead: "Made of", label: "Denim", swatch: "denim" },
  { test: /\bbamboo\b/i, lead: "Made of", label: "Bamboo", swatch: "bamboo" },
  { test: /reforestation wood/i, lead: "Made of", label: "Reforestation wood", swatch: "wood" },
  { test: /\b(wood|wooden)\b/i, lead: "Made of", label: "Wood", swatch: "wood" },
  { test: /\bcork\b/i, lead: "Made of", label: "Cork", swatch: "wood" },
  { test: /nuts and seeds/i, lead: "Made of", label: "Nuts and seeds", swatch: "grain" },
  { test: /\bcoffee\b.*\bbeans\b/is, lead: "Made of", label: "Coffee beans", swatch: "coffee" },
  { test: /plant-based hyaluronic acid/i, lead: "Made with", label: "Plant-based hyaluronic acid", swatch: "cream" },
  { test: /\brosemary\b/i, lead: "Made with", label: "Rosemary", swatch: "rosemary" },
  { test: /recycled (plastic|rubber|paper|glass|aluminum|steel)/i, lead: "Made of", label: "Recycled $1", swatch: "plastic" },
  { test: /\bfib(?:er|re)\b/i, lead: "Made of", label: "Fiber", swatch: "fiber" },
  { test: /\bglass\b/i, lead: "Made of", label: "Glass", swatch: "glass" },
  { test: /\b(stainless steel|steel|aluminum)\b/i, lead: "Made of", label: "$1", swatch: "metal" },
  { test: /\b(cardboard|paper)\b/i, lead: "Made of", label: "$1", swatch: "paper" },
];

// "Zero plastic" and "no glass" say what a product is not made of.
const NEGATED = /\b(?:zero|no|without|free of)\s+\w+/gi;

const RECYCLED_SWATCH: Record<string, string> = { paper: "paper", glass: "glass", aluminum: "metal", steel: "metal" };

export function materialOf(product: { name: string; description?: string | null }): Material | null {
  const text = `${product.name}. ${product.description ?? ""}`.replace(NEGATED, "");
  for (const { test, lead, label, swatch } of RULES) {
    const match = test.exec(text);
    if (!match) continue;
    const word = match[1]?.toLowerCase() ?? "";
    const named = label.replace("$1", word);
    return {
      lead,
      label: named.charAt(0).toUpperCase() + named.slice(1),
      swatch: label.startsWith("Recycled") ? (RECYCLED_SWATCH[word] ?? swatch) : swatch,
    };
  }
  return null;
}

export function formatPrice(price: number | string): string {
  return Number(price).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// The vision model answers with its own tags, in Portuguese and without accents.
const SCAN_TAGS: Record<string, Pick<Material, "label" | "swatch">> = {
  plastico: { label: "Plastic", swatch: "plastic" },
  papel: { label: "Paper", swatch: "paper" },
  papelao: { label: "Cardboard", swatch: "paper" },
  vidro: { label: "Glass", swatch: "glass" },
  metal: { label: "Metal", swatch: "metal" },
  organico: { label: "Organic waste", swatch: "coffee" },
  madeira: { label: "Wood", swatch: "wood" },
  tecido: { label: "Fabric", swatch: "cotton" },
};

/** Name of a scanned material; an unknown tag is shown as it came. */
export function scannedMaterial(tag: string): Pick<Material, "label" | "swatch"> {
  const words = tag.replace(/_/g, " ").toLowerCase();
  return SCAN_TAGS[words] ?? { label: words.charAt(0).toUpperCase() + words.slice(1), swatch: "blank" };
}
