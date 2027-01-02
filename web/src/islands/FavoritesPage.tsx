// Favorite products of the signed-in user (spec 019). Route: "/favorites".
import { useState } from "react";
import type { StoreProduct } from "@/types/store";
import { formatPrice } from "../lib/material";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { storeRequest, useStoreData } from "./parts/store/client";
import { Loading, StorePage, Thumb } from "./parts/store/ui";
import { t } from "../i18n";

export default function FavoritesPage() {
  const { data, error, reload } = useStoreData<{ favorites: StoreProduct[] }>("/api/favorites");
  const [problem, setProblem] = useState<string | null>(null);

  async function remove(id: number) {
    const res = await storeRequest("DELETE", `/api/favorites/${id}`);
    setProblem(res.error);
    await reload();
  }

  return (
    <StorePage title={t("Favorites")} account>
      {(problem ?? error) && <ErrorNotice>{problem ?? t(error?.message)}</ErrorNotice>}
      {!data ? (
        !error && <Loading what={t("your favorites")} />
      ) : data.favorites.length === 0 ? (
        <EmptyNotice title={t("No favorites yet")}>
          <p>{t("Open a product and add it to your favorites.")}</p>
          <a href="/products" className="btn-primary">
            {t("See the products")}
          </a>
        </EmptyNotice>
      ) : (
        <ul>
          {data.favorites.map((p) => (
            <li key={p.id} className="stitch flex items-center gap-4 border-[var(--color-border-hover)] py-5 first:border-t-0 first:pt-0">
              <Thumb product={p} />
              <div className="min-w-0 flex-1">
                <a href={`/products/${p.id}`} className="text-xl font-extrabold leading-tight hover:underline">
                  {t(p.name)}
                </a>
                <p className="text-[var(--color-text-secondary)]">
                  {t(p.brand)}. {!p.forSale ? t("Catalog only") : p.stock === 0 ? t("Sold out") : t("For sale here")}
                </p>
                <button type="button" onClick={() => remove(p.id)} className="inline-link min-h-[44px]" aria-label={t("Remove {name} from favorites", { name: p.name })}>
                  {t("Remove")}
                </button>
              </div>
              <strong className="whitespace-nowrap text-lg">{formatPrice(p.price)}</strong>
            </li>
          ))}
        </ul>
      )}
    </StorePage>
  );
}
