// Purchases of the signed-in user (spec 019). Route: "/orders".
import type { StoreOrder } from "@/types/store";
import { formatPrice } from "../lib/material";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { useStoreData } from "./parts/store/client";
import { Loading, SimulationNotice, StatusChip, StorePage, Thumb, shortDate } from "./parts/store/ui";
import { t } from "../i18n";

export default function OrdersPage() {
  const { data, error } = useStoreData<{ orders: StoreOrder[] }>("/api/orders");
  return (
    <StorePage title={t("My orders")} account>
      <SimulationNotice />
      {error ? (
        <ErrorNotice>{t(error.message)}</ErrorNotice>
      ) : !data ? (
        <Loading what={t("your orders")} />
      ) : data.orders.length === 0 ? (
        <EmptyNotice title={t("No orders yet")}>
          <a href="/products?store=1" className="btn-primary">
            {t("See what is for sale")}
          </a>
        </EmptyNotice>
      ) : (
        <ul className="grid gap-4">
          {data.orders.map((o) => (
            <li key={o.id}>
              <a href={`/orders/${o.id}`} className="panel group flex flex-wrap items-center gap-x-6 gap-y-3 p-5 hover:border-[var(--color-primary)]">
                <span className="flex gap-2">
                  {o.items.slice(0, 3).map((i, index) => (
                    <Thumb key={index} product={i} size="h-16 w-16" />
                  ))}
                </span>
                <span className="min-w-0 flex-1 basis-52">
                  <span className="block text-lg font-extrabold leading-tight group-hover:underline">
                    {o.items.map((i) => i.name).join(", ")}
                  </span>
                  <span className="text-[var(--color-text-secondary)]">
                    {o.number}, {shortDate(o.createdAt)}
                  </span>
                </span>
                <StatusChip status={o.status} />
                <strong className="whitespace-nowrap text-xl">{formatPrice(o.total)}</strong>
              </a>
            </li>
          ))}
        </ul>
      )}
    </StorePage>
  );
}
