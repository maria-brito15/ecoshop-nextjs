// Orders tab of the admin panel (REQ-SHOP-17): every order and its next step.
import { useState } from "react";
import type { OrderStatus, StoreOrder } from "@/types/store";
import { formatPrice } from "../../../lib/material";
import { EmptyNotice, ErrorNotice } from "../Notice";
import { storeRequest, useStoreData } from "./client";
import { Loading, METHOD_NAMES, StatusChip, shortDate } from "./ui";
import { t } from "../../../i18n";

const NEXT: Partial<Record<OrderStatus, { event: string; label: string }>> = {
  PAID: { event: "SHIPPED", label: "Mark as shipped" },
  SHIPPED: { event: "DELIVERED", label: "Mark as delivered" },
};
const th = "whitespace-nowrap border-b-2 border-dashed border-[var(--color-border-hover)] px-4 py-3 text-left font-extrabold";
const td = "border-b border-[var(--color-border)] px-4 py-3";

export default function AdminOrders() {
  const { data, error, reload } = useStoreData<{ orders: StoreOrder[] }>("/api/orders?scope=all");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function act(id: number, path: string, body?: unknown) {
    setBusy(true);
    const res = await storeRequest("POST", `/api/orders/${id}/${path}`, body);
    setProblem(res.error);
    await reload();
    setBusy(false);
  }

  return (
    <>
      <h2 className="mb-1 text-2xl">{t("Orders")}</h2>
      <p className="mb-5 text-[var(--color-text-secondary)]">{t("The newest 100. All of them are simulated: no money, no parcels.")}</p>
      {(problem ?? error) && (
        <div className="mb-5">
          <ErrorNotice>{problem ?? t(error?.message)}</ErrorNotice>
        </div>
      )}
      {!data ? (
        !error && <Loading what={t("the orders")} />
      ) : data.orders.length === 0 ? (
        <EmptyNotice title={t("No orders yet")} />
      ) : (
        <div className="panel overflow-x-auto" tabIndex={0} role="region" aria-label={t("Orders table")}>
          <table className="w-full">
            <thead>
              <tr>
                {["Order", "Customer", "Date", "Payment", "Total", "Status", "Actions"].map((h) => (
                  <th key={h} className={th}>
                    {t(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.orders.map((o) => {
                const next = NEXT[o.status];
                return (
                  <tr key={o.id}>
                    <td className={td}>
                      <a href={`/orders/${o.id}`} className="inline-link whitespace-nowrap">
                        {o.number}
                      </a>
                    </td>
                    <td className={td}>{o.customer}</td>
                    <td className={`${td} whitespace-nowrap`}>{shortDate(o.createdAt)}</td>
                    <td className={td}>{o.payment ? t(METHOD_NAMES[o.payment.method]) : t("Not chosen")}</td>
                    <td className={`${td} whitespace-nowrap font-bold`}>{formatPrice(o.total)}</td>
                    <td className={td}>
                      <StatusChip status={o.status} />
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {next && (
                        <button type="button" disabled={busy} className="inline-link mr-4 min-h-[44px]" onClick={() => act(o.id, "simulate", { event: next.event })}>
                          {t(next.label)}
                        </button>
                      )}
                      {(o.status === "PENDING_PAYMENT" || o.status === "PAID") && (
                        <button
                          type="button"
                          disabled={busy}
                          className="inline-link min-h-[44px]"
                          onClick={() => confirm(t("Cancel order {number}?", { number: o.number })) && act(o.id, "cancel")}
                        >
                          {t("Cancel")}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
