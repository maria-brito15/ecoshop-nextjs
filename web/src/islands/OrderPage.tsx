// One order (spec 019). Route: "/orders/[id]": payment, tracking, items and the next step.
import { useEffect, useState } from "react";
import type { StoreOrder } from "@/types/store";
import { formatPrice } from "../lib/material";
import Icon from "./parts/Icon";
import { ErrorNotice } from "./parts/Notice";
import { storeRequest, useStoreData } from "./parts/store/client";
import PaymentPanel from "./parts/store/PaymentPanel";
import { Loading, METHOD_NAMES, SimulationNotice, StatusChip, StorePage, Thumb, Totals, dateTime, orderTotals } from "./parts/store/ui";

function Tracking({ order }: { order: StoreOrder }) {
  const closed = order.status === "CANCELED" || order.status === "EXPIRED";
  const steps: [string, string | null][] = [
    ["Order placed", order.createdAt],
    ["Payment confirmed", order.paidAt],
    ...(closed
      ? ([[order.status === "CANCELED" ? "Canceled" : "Expired without payment", order.closedAt]] as [string, string | null][])
      : ([
          ["Shipped", order.shippedAt],
          ["Delivered", order.deliveredAt],
        ] as [string, string | null][])),
  ];
  return (
    <ol className="grid gap-4 sm:grid-cols-4">
      {steps
        .filter(([, at]) => at || !closed)
        .map(([label, at]) => (
          <li key={label} className={`border-t-4 pt-3 ${at ? "border-[var(--color-primary)]" : "border-dashed border-[var(--color-border-hover)]"}`}>
            <strong className="flex items-center gap-1.5">
              {at && <Icon name="check" size={18} />} {label}
            </strong>
            <span className="text-[var(--color-text-secondary)]">{at ? dateTime(at) : "Not yet"}</span>
          </li>
        ))}
    </ol>
  );
}

function paymentLine(order: StoreOrder): string {
  const p = order.payment;
  if (!p) return "Not chosen yet";
  if (p.method === "CARD") {
    return `${p.cardBrand} test card ending in ${p.cardLast4}${p.installments > 1 ? `, in ${p.installments} installments` : ""}`;
  }
  return METHOD_NAMES[p.method];
}

export default function OrderPage({ id }: { id: string }) {
  const { data, setData, error, reload } = useStoreData<{ order: StoreOrder }>(`/api/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const order = data?.order;
  const number = order?.number;
  const deadline = order?.status === "PENDING_PAYMENT" ? order.expiresAt : null;

  useEffect(() => {
    if (number) document.title = `Order ${number} | EcoShop`;
  }, [number]);

  // When the time to pay runs out, the page asks the server again (REQ-SHOP-16).
  useEffect(() => {
    if (!deadline) return;
    const timer = setTimeout(reload, Math.max(1000, new Date(deadline).getTime() - Date.now() + 1000));
    return () => clearTimeout(timer);
  }, [deadline, reload]);

  async function act(path: string, body?: unknown) {
    setBusy(true);
    const res = await storeRequest<{ order: StoreOrder }>("POST", `/api/orders/${id}/${path}`, body);
    if (res.data) setData(res.data);
    setProblem(res.error);
    setBusy(false);
  }

  if (!order) {
    return (
      <StorePage title={error?.status === 404 || error?.status === 400 ? "Order not found" : "Your order"}>
        {error ? <ErrorNotice>{error.message}</ErrorNotice> : <Loading what="the order" />}
        {error && (
          <a href="/orders" className="btn-primary mt-6">
            See my orders
          </a>
        )}
      </StorePage>
    );
  }

  const cancelable = order.status === "PENDING_PAYMENT" || order.status === "PAID";
  const next = order.status === "PAID" ? "SHIPPED" : order.status === "SHIPPED" ? "DELIVERED" : null;
  const refunded = order.payment?.status === "REFUNDED";

  return (
    <StorePage
      title={
        <>
          Order <span className="whitespace-nowrap">{order.number}</span>
        </>
      }
      lead={
        <span role="status">
          <StatusChip status={order.status} />
        </span>
      }
    >
      <SimulationNotice />
      {problem && (
        <div className="mb-6">
          <ErrorNotice>{problem}</ErrorNotice>
        </div>
      )}
      {order.status === "PENDING_PAYMENT" && <PaymentPanel order={order} onOrder={(o) => setData({ order: o })} />}

      <section aria-label="Tracking" className="mb-10">
        <Tracking order={order} />
        {next && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary" disabled={busy} onClick={() => act("simulate", { event: next })}>
              {next === "SHIPPED" ? "Simulate the shipping" : "Simulate the delivery"}
            </button>
            <p className="text-[var(--color-text-secondary)]">No parcel exists, so you move it along yourself.</p>
          </div>
        )}
      </section>

      <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
        <section>
          <h2 className="mb-2 text-3xl">Products</h2>
          <ul>
            {order.items.map((i, index) => (
              <li key={index} className="stitch flex items-center gap-4 border-[var(--color-border-hover)] py-4 first:border-t-0">
                <Thumb product={i} />
                <div className="min-w-0 flex-1">
                  {i.productId ? (
                    <a href={`/products/${i.productId}`} className="text-lg font-extrabold leading-tight hover:underline">
                      {i.name}
                    </a>
                  ) : (
                    <p className="text-lg font-extrabold leading-tight">{i.name}</p>
                  )}
                  <p className="text-[var(--color-text-secondary)]">
                    {i.quantity} × {formatPrice(i.unitPrice)}
                  </p>
                </div>
                <strong className="whitespace-nowrap">{formatPrice(i.total)}</strong>
              </li>
            ))}
          </ul>
        </section>
        <div className="grid gap-4">
          <section className="panel p-6" aria-label="Summary">
            <Totals rows={orderTotals(order)} total={order.total} />
            <p className="mt-3">
              {paymentLine(order)}
              {refunded && ". Refunded, in the simulation."}
            </p>
          </section>
          <section className="panel p-6">
            <h2 className="mb-2 text-xl">Made-up address</h2>
            <p>
              {order.address.recipient}
              <br />
              {order.address.line}
              <br />
              {order.address.city}, {order.address.zip}
            </p>
          </section>
          {order.payment?.status === "APPROVED" && (
            <a href={`/orders/${order.id}/receipt`} className="btn-primary">
              <Icon name="paper" size={18} /> Open the receipt
            </a>
          )}
          {cancelable && (
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => confirm("Cancel this order?") && act("cancel")}>
              Cancel order
            </button>
          )}
          <a href="/orders" className="inline-link py-2 text-center">
            See all my orders
          </a>
        </div>
      </div>
    </StorePage>
  );
}
