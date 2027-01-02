// Checkout (spec 019). Route: "/checkout". Address, shipping and payment on one page. It creates
// the order and then pays it; if the payment fails, the order page lets the person try again.
import { useState, type ReactNode } from "react";
import type { Cart, ShippingMethod, StoreAddress, StoreOrder } from "@/types/store";
import { formatPrice } from "../lib/material";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { storeRequest, useStoreData } from "./parts/store/client";
import PaymentFields, { usePayment } from "./parts/store/PaymentFields";
import { Loading, SimulationNotice, StorePage, Totals } from "./parts/store/ui";
import { t } from "../i18n";

const SHIPPING_NAMES: Record<ShippingMethod, string> = { STANDARD: "Standard", EXPRESS: "Express" };

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="stitch border-[var(--color-border-hover)] py-8 first:border-t-0 first:pt-0">
      <h2 className="mb-4 text-3xl">{title}</h2>
      {children}
    </section>
  );
}

const option = (on: boolean) => `panel flex cursor-pointer items-start gap-3 p-4 ${on ? "!border-[var(--color-primary)]" : ""}`;
const radio = "mt-1 h-5 w-5 accent-[#15803d]";

export default function CheckoutPage() {
  const { data: cartData, error: cartError, reload: reloadCart } = useStoreData<{ cart: Cart }>("/api/cart");
  const { data: addressData, error: addressError, reload } = useStoreData<{ addresses: StoreAddress[] }>("/api/addresses");
  const [chosen, setChosen] = useState<number | null>(null);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("STANDARD");
  const [checkoutKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const payment = usePayment();

  const cart = cartData?.cart;
  const addresses = addressData?.addresses ?? [];
  const addressId = chosen ?? addresses[0]?.id ?? null;
  const shipping = cart?.shipping.find((s) => s.method === shippingMethod);
  const loadError = cartError ?? addressError;

  async function generate() {
    setBusy(true);
    const res = await storeRequest<{ address: StoreAddress }>("POST", "/api/addresses", {});
    if (res.data) {
      await reload();
      setChosen(res.data.address.id);
    }
    setProblem(res.error);
    setBusy(false);
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    const draft = payment.draft();
    if (!shipping || addressId === null) return setProblem(t("Generate an address first"));
    if (draft.problem !== null) return setProblem(draft.problem);
    setBusy(true);
    setProblem(null);
    const created = await storeRequest<{ order: StoreOrder }>("POST", "/api/orders", {
      addressId,
      shippingMethod,
      checkoutKey,
      expectedTotal: shipping.total,
    });
    if (created.data === null) {
      setProblem(created.error);
      await reloadCart();
      return setBusy(false);
    }
    const { id } = created.data.order;
    await storeRequest("POST", `/api/orders/${id}/payments`, draft.body);
    // Whatever the payment said, the order page shows it and offers the next step.
    window.location.assign(`/orders/${id}`);
  }

  return (
    <StorePage title={t("Checkout")}>
      <SimulationNotice />
      {loadError ? (
        <ErrorNotice>{t(loadError.message)}</ErrorNotice>
      ) : !cart || !addressData ? (
        <Loading what={t("the checkout")} />
      ) : cart.items.length === 0 && !busy ? (
        <EmptyNotice title={t("There is nothing to check out")}>
          <a href="/products?store=1" className="btn-primary">
            {t("See what is for sale")}
          </a>
        </EmptyNotice>
      ) : (
        <form onSubmit={placeOrder} className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
          <div>
            <Step title={t("Where it would go")}>
              <p className="mb-4 text-[var(--color-text-secondary)]">
                {t("Addresses are made up by the store, in a city that does not exist. There is no field for yours.")}
              </p>
              {addresses.length > 0 && (
                <div className="mb-4 grid gap-3" role="radiogroup" aria-label={t("Address")}>
                  {addresses.map((a) => (
                    <label key={a.id} className={option(a.id === addressId)}>
                      <input type="radio" name="address" checked={a.id === addressId} onChange={() => setChosen(a.id)} className={radio} />
                      <span>
                        <strong className="block text-lg leading-tight">{a.recipient}</strong>
                        {a.line}
                        <br />
                        {a.city}, {a.zip}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {addresses.length < 5 && (
                <button type="button" onClick={generate} disabled={busy} className="btn-secondary">
                  {addresses.length === 0 ? t("Generate an address") : t("Generate another address")}
                </button>
              )}
            </Step>

            <Step title={t("Shipping")}>
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("Shipping")}>
                {cart.shipping.map((s) => (
                  <label key={s.method} className={option(s.method === shippingMethod)}>
                    <input type="radio" name="shipping" checked={s.method === shippingMethod} onChange={() => setShippingMethod(s.method)} className={radio} />
                    <span>
                      <strong className="block text-lg leading-tight">
                        {t(SHIPPING_NAMES[s.method])}, {s.price === 0 ? t("free") : formatPrice(s.price)}
                      </strong>
                      {s.days} {t("business days, if it were real")}
                    </span>
                  </label>
                ))}
              </div>
            </Step>

            <Step title={t("Payment")}>
              <PaymentFields payment={payment} total={shipping?.total ?? 0} />
            </Step>
          </div>

          <section className="panel p-6 lg:sticky lg:top-[calc(var(--spacing-header)+24px)]" aria-label={t("Summary")}>
            <ul className="mb-4">
              {cart.items.map((i) => (
                <li key={i.product.id} className="flex justify-between gap-4 py-1">
                  <span>
                    {i.quantity} × {t(i.product.name)}
                  </span>
                  <span className="whitespace-nowrap font-bold">{formatPrice(i.total)}</span>
                </li>
              ))}
            </ul>
            <div className="stitch border-[var(--color-border-hover)] pt-3">
              <Totals
                rows={[
                  ["Products", formatPrice(cart.subtotal)],
                  ["Shipping", shipping?.price === 0 ? "Free" : formatPrice(shipping?.price ?? 0)],
                ]}
                total={shipping?.total ?? 0}
              />
            </div>
            {problem && (
              <div className="mt-4">
                <ErrorNotice title={t("Check this first")}>{problem}</ErrorNotice>
              </div>
            )}
            <button type="submit" className="btn-primary mt-5 w-full" disabled={busy || addressId === null}>
              {busy ? t("One moment") : t("Place simulated order")}
            </button>
            {addressId === null && <p className="mt-2 text-[var(--color-text-secondary)]">{t("Generate an address to continue.")}</p>}
          </section>
        </form>
      )}
    </StorePage>
  );
}
