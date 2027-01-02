// Catalog (specs 017 and 018). Route: "/products". Search, category, brand and price filters,
// sorting and pagination; all of them are applied by the API to the whole catalog
// (REQ-CAT-06/07). Accepts ?categoryId= from the home page.
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import "./motion/config";
import { useListProducts, type ProductOrder } from "@/lib/hooks/useProducts";
import { useListCategories } from "@/lib/hooks/useCategories";
import { useListBrands } from "@/lib/hooks/useBrands";
import CatalogFilters, { MAX_PRICE } from "./parts/CatalogFilters";
import Icon from "./parts/Icon";
import ProductTag, { TagSkeleton } from "./parts/ProductTag";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { namesInCatalog, t } from "../i18n";

const PAGE_SIZE = 12;

function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  // A window of up to five pages around the current one.
  const first = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => first + i);
  return (
    <nav aria-label={t("Pages")} className="mt-12 flex flex-wrap items-center justify-center gap-2">
      <button type="button" onClick={() => onPage(page - 1)} disabled={page === 1} className="btn-secondary">
        {t("Previous")}
      </button>
      {pages.map((p) => (
        <button
          type="button"
          key={p}
          onClick={() => onPage(p)}
          aria-label={t("Page {p}", { p })}
          aria-current={p === page ? "page" : undefined}
          className={`h-12 w-12 rounded-[14px] font-bold ${
            p === page ? "bg-[var(--color-primary)] text-white" : "hover:bg-[var(--color-bg-surface-hover)]"
          }`}
        >
          {p}
        </button>
      ))}
      <button type="button" onClick={() => onPage(page + 1)} disabled={page === totalPages} className="btn-secondary">
        {t("Next")}
      </button>
    </nav>
  );
}

export default function ProductsPage() {
  const [page, setPage] = useState(1);
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | undefined>(undefined);
  const [brandId, setBrandId] = useState<number | undefined>(undefined);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
  const [priceInput, setPriceInput] = useState(MAX_PRICE);
  const [sortBy, setSortBy] = useState<ProductOrder>("relevance");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const fromUrl = Number(new URLSearchParams(window.location.search).get("categoryId"));
    if (Number.isInteger(fromUrl) && fromUrl > 0) setCategoryId(fromUrl);
    return () => clearTimeout(debounceRef.current);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const { data, loading, error } = useListProducts(page, PAGE_SIZE, categoryId, search, {
    brandId,
    maxPrice: maxPrice < MAX_PRICE ? maxPrice : undefined,
    sort: sortBy,
    also: namesInCatalog(search),
  });
  const { data: catData } = useListCategories();
  const { data: brandsData } = useListBrands();

  // ?store=1 (from the cart and the home page) starts on the brand that can be bought.
  const storeBrandId = brandsData?.brands.find((b) => b.isStore)?.id;
  useEffect(() => {
    if (storeBrandId && new URLSearchParams(window.location.search).get("store") === "1") setBrandId(storeBrandId);
  }, [storeBrandId]);

  const products = data?.products ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const categories = catData?.categories ?? [];
  const brands = (brandsData?.brands ?? []).filter((b) => b.status === "APPROVED");
  const activeFilters = [categoryId !== undefined, brandId !== undefined, maxPrice < MAX_PRICE].filter(Boolean).length;

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(name);
  }

  // Waits for the slider to rest before asking the API again.
  function handlePrice(value: number) {
    setPriceInput(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setMaxPrice(value);
      setPage(1);
    }, 300);
  }

  function clearFilters() {
    clearTimeout(debounceRef.current);
    setName("");
    setSearch("");
    setCategoryId(undefined);
    setBrandId(undefined);
    setMaxPrice(MAX_PRICE);
    setPriceInput(MAX_PRICE);
    setSortBy("relevance");
    setPage(1);
  }

  const filters = {
    categories,
    brands,
    categoryId,
    brandId,
    price: priceInput,
    onPrice: handlePrice,
    onCategory: (id: number | undefined) => {
      setCategoryId(id);
      setPage(1);
    },
    onBrand: (id: number | undefined) => {
      setBrandId(id);
      setPage(1);
    },
    onClear: clearFilters,
  };

  return (
    <main className="min-h-screen">
      <div className="band">
        <div className="container-eco flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-10 pt-8 md:pb-12 md:pt-12">
          <h1 className="headline !text-[clamp(2.75rem,6vw,4.75rem)]">{t("Products")}</h1>
          <form onSubmit={handleSearch} role="search" className="flex w-full gap-2 md:w-[26rem]">
            <input
              type="search"
              aria-label={t("Search products")}
              placeholder={t("T-shirt, coffee, shampoo")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field min-w-0 flex-1"
            />
            <button type="submit" className="btn-primary">
              {t("Search")}
            </button>
          </form>
        </div>
      </div>

      <div className="container-eco flex items-start gap-12 py-8 md:py-10">
        <aside aria-label={t("Filters")} className="hidden w-60 shrink-0 lg:block">
          <CatalogFilters idPrefix="side" {...filters} />
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-lg font-bold">
              {loading ? t("Loading products") : t(total === 1 ? "{total} product" : "{total} products", { total })}
            </p>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="btn-secondary flex-1 sm:flex-none lg:!hidden"
              >
                <Icon name="filter" size={18} />
                {t("Filters")}{activeFilters > 0 ? ` (${activeFilters})` : ""}
              </button>
              <select
                aria-label={t("Sort by")}
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as ProductOrder);
                  setPage(1);
                }}
                className="field !w-auto flex-1 font-semibold sm:flex-none"
              >
                <option value="relevance">{t("Relevance")}</option>
                <option value="price_asc">{t("Lowest price")}</option>
                <option value="price_desc">{t("Highest price")}</option>
                <option value="name_asc">{t("Name, A to Z")}</option>
                <option value="name_desc">{t("Name, Z to A")}</option>
              </select>
            </div>
          </div>

          {error ? (
            <ErrorNotice title={t("The products did not load")}>
              <p>{error}</p>
              <button type="button" onClick={() => window.location.reload()} className="inline-link min-h-[44px]">
                {t("Try again")}
              </button>
            </ErrorNotice>
          ) : loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <TagSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyNotice title={t("No product matches these filters")}>
              <button type="button" onClick={clearFilters} className="btn-primary">
                {t("Clear filters")}
              </button>
            </EmptyNotice>
          ) : (
            <div className="grid gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product, i) => (
                <motion.div
                  key={product.id}
                  data-reveal=""
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.45, ease: [0.2, 1, 0.3, 1], delay: (i % 3) * 0.06 }}
                >
                  <div className="h-full rounded-[28px] border-2 [--tag-ring:#0f3d26] border-[var(--color-border)]">
                    <ProductTag product={product} showCertificates />
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {totalPages > 1 && !loading && <Pagination page={page} totalPages={totalPages} onPage={setPage} />}
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-[1100] lg:hidden">
          <div onClick={() => setDrawerOpen(false)} aria-hidden="true" className="absolute inset-0 bg-[#0f3d26]/70" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("Filters")}
            className="absolute inset-y-0 left-0 flex w-[min(22rem,90vw)] animate-[slideInLeft_0.2s_ease] flex-col bg-[var(--color-bg-surface)]"
          >
            <div className="flex items-center justify-between border-b-2 border-dashed border-[var(--color-border-hover)] py-3 pl-5 pr-3">
              <h2 className="text-2xl">{t("Filters")}</h2>
              <button
                type="button"
                autoFocus
                onClick={() => setDrawerOpen(false)}
                aria-label={t("Close filters")}
                className="grid h-11 w-11 place-items-center"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <CatalogFilters idPrefix="drawer" {...filters} />
            </div>
            <div className="border-t-2 border-dashed border-[var(--color-border-hover)] p-4">
              <button type="button" onClick={() => setDrawerOpen(false)} className="btn-primary w-full">
                {loading ? t("Show products") : t(total === 1 ? "Show {total} product" : "Show {total} products", { total })}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
