// Visited products, kept in this browser only (REQ-PERF-05, ADR-0004). Written by the
// product page and read by the profile.
const KEY = "ecoshop_history";
const LIMIT = 50;

export interface HistoryItem {
  productId: number;
  name: string;
  photoUrl?: string;
  price: number;
  visitedAt: string;
  /** Absent in visits recorded before spec 018. */
  description?: string;
}

export function readHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

/** Most recent first, one entry per product. */
export function recordVisit(item: HistoryItem): void {
  try {
    const others = readHistory().filter((h) => h.productId !== item.productId);
    localStorage.setItem(KEY, JSON.stringify([item, ...others].slice(0, LIMIT)));
  } catch {
    // localStorage unavailable (e.g. private mode); history is not critical.
  }
}
