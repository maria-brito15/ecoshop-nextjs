// Notification choices, language and theme of the account page (REQ-PERF-11, REQ-CONT-09).
import type { NotificationSettings, NotificationsResponse } from "@/types/notification";
import { useState } from "react";
import { changeLanguage, getLang, LANGUAGES, t, type Lang } from "../../../i18n";
import { ErrorNotice } from "../Notice";
import { storeRequest, useStoreData } from "../store/client";

const CHOICES: { key: keyof NotificationSettings; label: string; hint: string }[] = [
  { key: "orders", label: "My orders", hint: "Payment confirmed, shipped, delivered or canceled" },
  { key: "favorites", label: "My favorites", hint: "A favorite is back in stock or costs less" },
];

export function NotificationChoices() {
  const { data, setData, error } = useStoreData<NotificationsResponse>("/api/notifications");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function choose(change: Partial<NotificationSettings>) {
    setBusy(true);
    const res = await storeRequest<NotificationsResponse>("PUT", "/api/notifications", change);
    if (res.data) setData(res.data);
    setProblem(res.error);
    setBusy(false);
  }

  return (
    <>
      <p className="mb-3 text-[var(--color-text-secondary)]">{t("Notices appear here on the site. EcoShop sends no email or text message.")}</p>
      {(problem ?? error) && <ErrorNotice>{problem ?? error?.message}</ErrorNotice>}
      {CHOICES.map(({ key, label, hint }) => (
        <label key={key} className="flex min-h-[56px] cursor-pointer items-center gap-4 py-2">
          <span className="flex-1">
            <span className="block font-bold">{t(label)}</span>
            <span className="text-[var(--color-text-secondary)]">{t(hint)}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="switch"
            checked={data?.settings[key] ?? false}
            disabled={!data || busy}
            onChange={(e) => choose({ [key]: e.target.checked })}
          />
        </label>
      ))}
    </>
  );
}

export function LanguageChoice() {
  return (
    <div role="group" aria-label={t("Language")} className="flex gap-2">
      {(Object.entries(LANGUAGES) as [Lang, string][]).map(([lang, name]) => {
        const on = lang === getLang();
        return (
          <button
            key={lang}
            type="button"
            lang={lang}
            aria-pressed={on}
            onClick={() => on || changeLanguage(lang)}
            className={`min-h-[44px] rounded-full border-2 px-5 font-bold ${on ? "border-[#0f3d26] bg-[#0f3d26] text-white dark:border-[#c8ee8f]" : "border-[var(--color-border-hover)]"}`}
          >
            {name}
          </button>
        );
      })}
    </div>
  );
}
