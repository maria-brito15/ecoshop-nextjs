// What the person opened in this browser, as a list and by material (REQ-PERF-05, REQ-PERF-06).
import { formatPrice, materialOf } from "../../../lib/material";
import type { HistoryItem } from "../history";
import { locale, t } from "../../../i18n";

export function Visited({ history }: { history: HistoryItem[] }) {
  return (
    <ul>
      {history.map((item) => {
        const material = materialOf(item);
        return (
          <li key={item.productId} className="stitch border-[var(--color-border-hover)] first:border-t-0">
            <a href={`/products/${item.productId}`} className="group flex items-center gap-4 py-4">
              <span
                className={`block h-16 w-16 shrink-0 overflow-hidden rounded-[14px] swatch-${material?.swatch ?? "blank"}`}
              >
                {item.photoUrl && <img src={item.photoUrl} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-extrabold leading-tight group-hover:underline">{t(item.name)}</span>
                <span className="text-[var(--color-text-secondary)]">
                  {t("Seen on")} {new Date(item.visitedAt).toLocaleDateString(locale(), { day: "numeric", month: "long" })}
                </span>
              </span>
              <strong className="whitespace-nowrap">{formatPrice(item.price)}</strong>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Counted from the user's own visits; nothing here is estimated (REQ-PERF-06). */
export function Materials({ history }: { history: HistoryItem[] }) {
  const counts = new Map<string, { swatch: string; total: number }>();
  for (const item of history) {
    const material = materialOf(item);
    const label = material?.label ?? "Not listed";
    const current = counts.get(label);
    counts.set(label, { swatch: material?.swatch ?? "blank", total: (current?.total ?? 0) + 1 });
  }
  const rows = [...counts].sort((a, b) => b[1].total - a[1].total);
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {rows.map(([label, { swatch, total }]) => (
        <li key={label} className="overflow-hidden rounded-[20px] border-2 border-[var(--color-border)] bg-[var(--color-bg-surface)]">
          <div className={`swatch-${swatch} h-24`} />
          <p className="flex items-start justify-between gap-3 p-4 text-lg font-extrabold leading-tight">
            {t(label)} <span className="text-2xl leading-none text-[var(--color-link)]">{total}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
