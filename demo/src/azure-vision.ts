// Replaces lib/ai/providers/azure-vision.ts. The demo has no vision model: it does not look at
// the photo and says so on the page. Each scan brings the next example.
const EXAMPLES = [
  { tagName: "papelao", probability: 0.93 },
  { tagName: "vidro", probability: 0.91 },
  { tagName: "plastico", probability: 0.88 },
  { tagName: "outros", probability: 0.52 },
  { tagName: "metal", probability: 0.95 },
];
let next = 0;

export async function classifyImage(_image: unknown) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return [EXAMPLES[next++ % EXAMPLES.length]];
}
