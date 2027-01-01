// Replaces lib/ai/providers/gemini-chat.ts. The demo calls no AI service: the scan falls back to
// the app's own written analysis, and the chat answers from the short list below.
const ANSWERS: [RegExp, string][] = [
  [/glass|bottle|jar/i, "Rinse glass and take it to glass recycling. It can be recycled again and again. Wrap broken glass in paper before you put it out, so nobody gets cut."],
  [/plastic/i, "Empty and rinse plastic packaging before recycling. Rigid plastics, such as bottles and pots, are accepted in more places than thin films, so check what your city collects."],
  [/paper|cardboard|box/i, "Keep paper and cardboard dry and clean, and flatten the boxes. Greasy or soiled paper goes with the waste that is not recycled."],
  [/batter|electronic|phone|lamp/i, "Batteries, lamps and electronics never go in the common bin. Take them to a collection point, often found in stores that sell them."],
  [/compost|food|organic/i, "Fruit and vegetable scraps, coffee grounds and dry leaves make good compost. Leave out meat, dairy and oil in a home composter."],
  [/cloth|shirt|cotton|textile|jeans/i, "Wear it longer, mend it, or pass it on. Clothes that are past use can become cleaning rags or go to a textile collection point."],
];
const OTHER = "I only have a few written answers here. Try asking about glass, plastic, paper, batteries, compost or clothes.";

export const isGeminiConfigured = () => true;
export const generateText = async () => null;

export async function generateWithHistory(contents: unknown[]): Promise<string> {
  const last = contents.at(-1) as { parts: { text: string }[] };
  const question = last.parts[0].text;
  await new Promise((resolve) => setTimeout(resolve, 500));
  return `Sample answer, not from an AI. ${ANSWERS.find(([topic]) => topic.test(question))?.[1] ?? OTHER}`;
}
