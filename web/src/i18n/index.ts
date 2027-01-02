// Texts of the interface in English and Portuguese (ADR-0027). The English sentence is the key,
// so the code reads as it did with one language, and a missing translation shows in English.
import { PT, PT_CATALOG } from "./pt";

export const LANGUAGES = { en: "English", pt: "Português" } as const;
export type Lang = keyof typeof LANGUAGES;
export const LANG_COOKIE = "ecoshop_lang";

/** The browser follows the page it received; the server follows the request (middleware.ts). */
let source = (): Lang => (typeof document !== "undefined" && document.documentElement.lang.startsWith("pt") ? "pt" : "en");
export const setLanguageSource = (read: () => Lang): void => void (source = read);

export const getLang = (): Lang => source();
export const locale = (): string => (getLang() === "pt" ? "pt-BR" : "en-GB");

/** `t("Only {stock} left", { stock: 3 })`. Text with no translation, such as a name, is returned as it is. */
export function t<T extends string | null | undefined>(text: T, values?: Record<string, string | number>): T {
  if (!text) return text;
  let out: string = (getLang() === "pt" && PT[text]) || text;
  for (const [key, value] of Object.entries(values ?? {})) out = out.replaceAll(`{${key}}`, String(value));
  return out as T;
}

/** What the person chose, or else what the browser asks for. */
export function pickLanguage(cookie: string | undefined, accept: string | null): Lang {
  if (cookie === "en" || cookie === "pt") return cookie;
  return /^\s*pt\b/i.test(accept ?? "") ? "pt" : "en";
}

export function changeLanguage(lang: Lang): void {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}

/** Original product names whose translation matches the search (REQ-CAT-13). */
export function namesInCatalog(search: string): string[] {
  const wanted = search.trim().toLowerCase();
  if (getLang() === "en" || wanted.length < 3) return [];
  return Object.entries(PT_CATALOG)
    .filter(([name, translated]) => translated.toLowerCase().includes(wanted) && !name.endsWith("."))
    .map(([name]) => name)
    .slice(0, 20);
}
