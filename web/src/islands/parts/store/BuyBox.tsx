// Purchase area of a product (spec 019): quantity and cart for the store brand, favorite for all.
import { useEffect, useState } from "react";
import { fetchSession } from "@/lib/hooks/session";
import type { Cart, StoreProduct } from "@/types/store";
import Icon from "../Icon";
import { ErrorNotice } from "../Notice";
import { storeRequest } from "./client";
import { Quantity } from "./ui";
import { t } from "../../../i18n";

const MAX = 10;

function FavoriteButton({ productId }: { productId: number }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (!(await fetchSession())) return;
      const res = await storeRequest<{ favorites: StoreProduct[] }>("GET", "/api/favorites");
      if (active && res.data) setOn(res.data.favorites.some((f) => f.id === productId));
    })();
    return () => {
      active = false;
    };
  }, [productId]);

  async function toggle() {
    setBusy(true);
    const res = await storeRequest(on ? "DELETE" : "PUT", `/api/favorites/${productId}`);
    if (res.error === null) setOn(!on);
    setBusy(false);
  }

  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={on} className="btn-secondary">
      <Icon name="heart" size={18} className={on ? "fill-current" : ""} /> {on ? t("In your favorites") : t("Add to favorites")}
    </button>
  );
}

export default function BuyBox({ product }: { product: { id: number; name: string; stock: number; forSale: boolean } }) {
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<number | null>(null);

  async function add(goToCart: boolean) {
    setBusy(true);
    setError(null);
    setAdded(null);
    const current = await storeRequest<{ cart: Cart }>("GET", "/api/cart");
    const inCart = current.data?.cart.items.find((i) => i.product.id === product.id)?.quantity ?? 0;
    const res =
      current.error === null
        ? await storeRequest<{ cart: Cart }>("PUT", "/api/cart", { productId: product.id, quantity: Math.min(MAX, inCart + quantity) })
        : current;
    setBusy(false);
    if (res.error !== null) return setError(res.error);
    if (goToCart) return window.location.assign("/cart");
    setAdded(Math.min(MAX, inCart + quantity));
  }

  if (!product.forSale) {
    return (
      <div className="mt-6">
        <p className="mb-4 text-[var(--color-text-secondary)]">
          {t("This brand is here as a catalog entry. You can only buy EcoShop’s own products.")}
        </p>
        <FavoriteButton productId={product.id} />
      </div>
    );
  }

  return (
    <div className="panel mt-7 p-5">
      <p className="mb-4 font-bold">
        {product.stock === 0 ? t("Sold out") : product.stock <= 5 ? t("Only {stock} left", { stock: product.stock }) : t("In stock")}
      </p>
      {product.stock > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Quantity value={quantity} max={Math.min(MAX, product.stock)} disabled={busy} label={t(product.name)} onChange={setQuantity} />
          <button type="button" className="btn-primary flex-1" disabled={busy} onClick={() => add(true)}>
            {t("Buy now")}
          </button>
          <button type="button" className="btn-secondary flex-1 whitespace-nowrap" disabled={busy} onClick={() => add(false)}>
            <Icon name="bag" size={18} /> {t("Add to cart")}
          </button>
        </div>
      )}
      <div role="status">
        {added !== null && (
          <p className="mb-3">
            {t("You have")} {added} {t("in the cart.")}{" "}
            <a href="/cart" className="inline-link">
              {t("Open the cart")}
            </a>
          </p>
        )}
      </div>
      {error && (
        <div className="mb-3">
          <ErrorNotice title={t("Not added")}>{error}</ErrorNotice>
        </div>
      )}
      <FavoriteButton productId={product.id} />
      <p className="mt-4 text-[var(--color-text-secondary)]">{t("Simulated purchase: nothing is charged or delivered.")}</p>
    </div>
  );
}
