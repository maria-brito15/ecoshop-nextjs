// Notices of the signed-in user (spec 022). Route: "/notifications".
import { useState } from "react";
import type { NotificationKind, NotificationsResponse } from "@/types/notification";
import { t } from "../i18n";
import Icon, { type IconName } from "./parts/Icon";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { storeRequest, useStoreData } from "./parts/store/client";
import { dateTime, Loading, StorePage } from "./parts/store/ui";

const KINDS: Record<NotificationKind, { icon: IconName; text: string }> = {
  ORDER_PAID: { icon: "check", text: "Payment confirmed for order {subject}" },
  ORDER_SHIPPED: { icon: "box", text: "Order {subject} is on its way" },
  ORDER_DELIVERED: { icon: "store", text: "Order {subject} was delivered" },
  ORDER_CANCELED: { icon: "close", text: "Order {subject} was canceled" },
  BACK_IN_STOCK: { icon: "bag", text: "{subject} is back in stock" },
  PRICE_DROP: { icon: "tag", text: "{subject} costs less now" },
};

export default function NotificationsPage() {
  const { data, setData, error } = useStoreData<NotificationsResponse>("/api/notifications");
  const [problem, setProblem] = useState<string | null>(null);

  async function markRead() {
    const res = await storeRequest<NotificationsResponse>("PUT", "/api/notifications", { read: true });
    if (res.data) setData(res.data);
    setProblem(res.error);
  }

  return (
    <StorePage title={t("Notifications")} account>
      {(problem ?? error) && <ErrorNotice>{problem ?? error?.message}</ErrorNotice>}
      {!data ? (
        !error && <Loading what={t("your notifications")} />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-lg font-bold">
              {data.unread === 0 ? t("You are up to date") : t(data.unread === 1 ? "{unread} new notification" : "{unread} new notifications", { unread: data.unread })}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              {data.unread > 0 && (
                <button type="button" onClick={markRead} className="btn-secondary">
                  {t("Mark all as read")}
                </button>
              )}
              <a href="/profile" className="inline-link inline-flex min-h-[44px] items-center">
                {t("Choose what to receive")}
              </a>
            </div>
          </div>
          {data.notifications.length === 0 ? (
            <EmptyNotice title="Nothing here yet">
              <p>{t("Order updates and news about your favorites show up here.")}</p>
            </EmptyNotice>
          ) : (
            <ul className="grid gap-3">
              {data.notifications.map(({ id, kind, subject, link, createdAt, read }) => (
                <li key={id}>
                  <a href={link} className={`panel group flex items-center gap-4 p-5 hover:border-[var(--color-primary)] ${read ? "" : "!bg-[var(--color-primary-light)]"}`}>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#0f3d26] text-white">
                      <Icon name={KINDS[kind].icon} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-lg group-hover:underline ${read ? "font-semibold" : "font-extrabold"}`}>
                        {t(KINDS[kind].text, { subject: t(subject) })}
                      </span>
                      <span className="text-[var(--color-text-secondary)]">{dateTime(createdAt)}</span>
                    </span>
                    {!read && <span className="chip">{t("New")}</span>}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </StorePage>
  );
}
