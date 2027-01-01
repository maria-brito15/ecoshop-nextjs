// Home page (specs 017 and 018). Route: "/". It explains the idea of the shop (read the
// label first), shows products from the API and points to the scanner and the guides.
import Link from "next/link";
import { useListProducts } from "@/lib/hooks/useProducts";
import { useListCategories } from "@/lib/hooks/useCategories";
import type { Product } from "@/types/api";
import { formatPrice, materialOf } from "../lib/material";
import { useScrollReveal } from "./motion/useScrollReveal";
import ProductTag, { MaterialLine, TagSkeleton, TagTop } from "./parts/ProductTag";
import { ErrorNotice } from "./parts/Notice";

/**
 * The large tag of the hero. Until a real product arrives (or without JavaScript) it is a
 * blank label that explains what each line is for; no product is invented.
 */
function HeroTag({ product }: { product?: Product }) {
  const certificate = product?.certificates?.[0]?.certificate.name;
  return (
    <div className="w-[min(24rem,100%)] rotate-[3.5deg]">
      <div className="tag shadow-[16px_20px_0_var(--color-band-shade)]">
        {product ? <TagTop product={product} /> : <div className="tag-top swatch-cotton" />}
        <div className="tag-body !p-6">
          {product ? (
            <MaterialLine product={product} className="text-[2.6rem] !leading-[0.98] !tracking-[-0.04em]" />
          ) : (
            <div>
              <p className="text-[0.95rem] text-[var(--color-text-secondary)]">First line</p>
              <p className="text-[2.6rem] font-extrabold leading-[0.98] tracking-[-0.04em]">What it’s made of</p>
            </div>
          )}
          <div className="stitch mt-4 flex items-start justify-between gap-3 pt-4">
            <div>
              <p className="font-bold leading-snug">{product?.name ?? "Then the product"}</p>
              <p className="text-[var(--color-text-secondary)]">{product?.brand?.name ?? "and who makes it"}</p>
            </div>
            <strong className="whitespace-nowrap text-xl font-extrabold">
              {product ? formatPrice(product.price) : "Price last"}
            </strong>
          </div>
          <div className="mt-2">
            <span className="chip">{certificate ?? "Certificate, if it has one"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { data: productsData, loading, error } = useListProducts(1, 8);
  const { data: categoriesData } = useListCategories();

  const products = productsData?.products ?? [];
  const categories = categoriesData?.categories ?? [];
  const total = productsData?.total ?? 0;
  const hero = products.find((p) => materialOf(p) && p.certificates?.length) ?? products[0];
  // The shelf starts with products that name their material.
  const shelf = [...products]
    .filter((p) => p.id !== hero?.id)
    .sort((a, b) => Number(!materialOf(a)) - Number(!materialOf(b)))
    .slice(0, 4);

  useScrollReveal();

  return (
    <main>
      <section className="band overflow-hidden">
        <div className="container-eco grid items-center gap-12 pb-20 pt-10 md:pb-24 md:pt-16 lg:grid-cols-[1.25fr_1fr]">
          <div className="animate-on-scroll">
            <h1 className="headline">Know what it’s made&nbsp;of.</h1>
            <p className="mb-8 mt-6 max-w-[31em] text-xl">
              Every product here starts with its material. Then comes who makes it and which certificates it holds.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/products" className="btn-primary">
                See the products
              </Link>
              <Link href="/ai-scan" className="btn-secondary">
                Scan a material
              </Link>
            </div>
          </div>
          <div className="flex justify-center px-3">
            <HeroTag product={hero} />
          </div>
        </div>
      </section>

      <section id="products" className="deep on-deep">
        <div className="container-eco py-16 md:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
            <h2 className="section-title">Read the label first</h2>
            <Link href="/products" className="inline-link inline-flex min-h-[44px] items-center">
              {total > 0 ? `All ${total} products` : "All products"}
            </Link>
          </div>

          {error ? (
            <div className="text-[var(--color-text-primary)]">
              <ErrorNotice title="The products did not load">
                <p>{error}</p>
                <button type="button" onClick={() => window.location.reload()} className="inline-link min-h-[44px]">
                  Try again
                </button>
              </ErrorNotice>
            </div>
          ) : loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <TagSkeleton key={i} />
              ))}
            </div>
          ) : shelf.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {shelf.map((p) => (
                <ProductTag key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p>No products yet.</p>
          )}
        </div>
      </section>

      {categories.length > 0 && (
        <section className="container-eco py-16 md:py-20">
          <h2 className="section-title mb-6">Or start from what you need</h2>
          <ul>
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id} className="stitch border-[var(--color-border-hover)]">
                <Link
                  href={`/products?categoryId=${cat.id}`}
                  className="group grid gap-x-8 gap-y-1 py-5 md:grid-cols-[1fr_1.4fr]"
                >
                  <span className="text-2xl font-extrabold tracking-[-0.02em] group-hover:text-[var(--color-link)] group-hover:underline">
                    {cat.name}
                  </span>
                  <span className="text-[var(--color-text-secondary)]">{cat.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-eco pb-16 md:pb-20">
        <div className="panel grid items-center gap-x-12 gap-y-6 p-7 md:grid-cols-[1.5fr_auto] md:p-10">
          <div>
            <h2 className="section-title">Buy it, in pretend</h2>
            <p className="mt-4 max-w-[36em] text-xl text-[var(--color-text-secondary)]">
              EcoShop’s own products have a whole store behind them: cart, Pix, cards, receipts and tracking. It is a simulation, so
              nothing is charged.
            </p>
          </div>
          <Link href="/products?store=1" className="btn-primary justify-self-start">
            Open the store
          </Link>
        </div>
      </section>

      <section className="band">
        <div className="container-eco grid items-center gap-x-12 gap-y-8 py-16 md:grid-cols-[1.5fr_auto] md:py-20">
          <div>
            <h2 className="section-title">No label? Take a photo.</h2>
            <p className="mt-4 max-w-[36em] text-xl">
              EcoScan names the material in your photo and explains how to reuse, recycle or throw it away.
            </p>
          </div>
          <Link href="/ai-scan" className="btn-primary justify-self-start">
            Open EcoScan
          </Link>
        </div>
      </section>

      <section className="container-eco grid items-center gap-x-12 gap-y-8 py-16 md:grid-cols-[1.5fr_auto] md:py-20">
        <div className="animate-on-scroll">
          <h2 className="section-title">And when you’re done with it?</h2>
          <p className="mt-4 max-w-[36em] text-xl text-[var(--color-text-secondary)]">
            Short guides on where each material goes next, and a quiz to check what you know.
          </p>
        </div>
        <Link href="/education" className="btn-secondary justify-self-start">
          Read the guides
        </Link>
      </section>
    </main>
  );
}
