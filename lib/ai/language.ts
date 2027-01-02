// Languages the AI can answer in: the ones of the interface (ADR-0027).
export const ANSWER_LANGUAGES = { en: "English", pt: "Brazilian Portuguese" } as const;

export type AnswerLanguage = keyof typeof ANSWER_LANGUAGES;

export const toAnswerLanguage = (value: unknown): AnswerLanguage => (value === "pt" ? "pt" : "en");
