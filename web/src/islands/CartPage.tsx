// Cart (spec 019). Route: "/cart", signed-in users only.
import { useState } from "react";
import type { Cart } from "@/types/store";
import { formatPrice } from "../lib/material";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { storeRequest, useStoreData } from "./parts/store/client";
import { Loading, Quantity, SimulationNotice, StorePage, Thumb, Totals } from "./parts/store/ui";
import { t } from "../i18n";

export default function CartPage() {
  const { data, setData, error } = useStoreData<{ cart: Cart }>("/api/cart");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const cart = data?.cart;

  async function set(productId: number, quantity: number) {
    setBusy(true);
    const res = await storeRequest<{ cart: Cart }>("PUT", "/api/cart", { productId, quantity });
    if (res.data) setData(res.data);
    setProblem(res.error);
    setBusy(false);
  }

  const standard = cart?.shipping[0];
  const blocked = cart?.items.some((i) => !i.available) ?? false;

  return (
    <StorePage title={t("Your cart")}>
      <SimulationNotice />
      {(problem ?? error) && (
        <div className="mb-6">
          <ErrorNotice>{problem ?? t(error?.message)}</ErrorNotice>
        </div>
      )}
      {!cart ? (
        !error && <Loading what={t("your cart")} />
      ) : cart.items.length === 0 ? (
        <EmptyNotice title={t("Your cart is empty")}>
          <p>{t("EcoShop’s own products can be bought. The other brands are here as a catalog.")}</p>
          <a href="/products?store=1" className="btn-primary">
            {t("See what is for sale")}
          </a>
        </EmptyNotice>
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
          <ul>
            {cart.items.map(({ product, quantity, total, available }) => (
              <li key={product.id} className="stitch flex gap-4 border-[var(--color-border-hover)] py-5 first:border-t-0 first:pt-0">
                <Thumb product={product} size="h-24 w-24" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-x-4">
                    <a href={`/products/${product.id}`} className="text-xl font-extrabold leading-tight hover:underline">
                      {t(product.name)}
                    </a>
                    <strong className="whitespace-nowrap text-xl">{formatPrice(total)}</strong>
                  </div>
                  <p className="text-[var(--color-text-secondary)]">{formatPrice(product.price)} {t("each")}</p>
                  {!available && (
                    <p className="font-bold text-[var(--color-error)]">
                      {product.stock === 0 ? t("Sold out. Remove it to continue.") : t("Only {stock} left. Lower the quantity to continue.", { stock: product.stock })}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Quantity value={quantity} max={Math.min(10, product.stock)} disabled={busy} label={t(product.name)} onChange={(n) => set(product.id, n)} />
                    <button type="button" disabled={busy} onClick={() => set(product.id, 0)} className="inline-link min-h-[44px]" aria-label={t("Remove {name}", { name: product.name })}>
                      {t("Remove")}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <section className="panel p-6" aria-label={t("Summary")}>
            <Totals
              rows={[
                ["Products", formatPrice(cart.subtotal)],
                ["Standard shipping", standard?.price === 0 ? "Free" : formatPrice(standard?.price ?? 0)],
              ]}
              total={standard?.total ?? cart.subtotal}
            />
            <button type="button" className="btn-primary mt-5 w-full" disabled={blocked || busy} onClick={() => window.location.assign("/checkout")}>
              {t("Go to checkout")}
            </button>
            <a href="/products?store=1" className="btn-secondary mt-2 w-full">
              {t("Keep shopping")}
            </a>
          </section>
        </div>
      )}
    </StorePage>
  );
}
