// Home page (spec 022). Route: "/". It invites the visitor to choose a habit, which grows in the
// garden, and then shows products that say what they are made of, the scanner and the guides.
import Link from "next/link";
import { useListProducts } from "@/lib/hooks/useProducts";
import { useListCategories } from "@/lib/hooks/useCategories";
import { t } from "../i18n";
import { materialOf } from "../lib/material";
import { useScrollReveal } from "./motion/useScrollReveal";
import Garden from "./parts/garden/Garden";
import { HABITS, useHabits } from "./parts/garden/habits";
import Icon, { type IconName } from "./parts/Icon";
import ProductTag, { TagSkeleton } from "./parts/ProductTag";
import { ErrorNotice } from "./parts/Notice";

function Hero() {
  const { planted, toggle } = useHabits();
  return (
    <section className="band overflow-hidden">
      <div className="container-eco grid items-end gap-x-14 gap-y-8 pt-10 md:pt-14 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="headline lg:!text-[clamp(3rem,4.9vw,4.9rem)]">{t("Change the world. Start small.")}</h1>
          <p className="mt-5 max-w-[30em] text-xl">
            {t("Nobody fixes the planet alone, and nobody needs to do everything. Pick one thing for this week and see it grow.")}
          </p>
          <Link href="/products" className="btn-primary mt-7">
            {t("Shop with a purpose")}
          </Link>
        </div>
        <div role="group" aria-labelledby="habits-title">
          <h2 id="habits-title" className="mb-3 text-2xl">
            {t("This week I will")}
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {HABITS.map(({ id, text }) => {
              const on = planted.includes(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(id)}
                    className={`inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-[#0f3d26] px-4 text-left font-bold dark:border-[#c8ee8f] ${
                      on ? "bg-[#0f3d26] text-white dark:bg-[#c8ee8f] dark:text-[#0f3d26]" : "bg-[var(--color-bg-surface)] hover:bg-[var(--color-sun)] hover:text-[#12301d]"
                    }`}
                  >
                    <Icon name={on ? "check" : "sprout"} size={18} />
                    {t(text)}
                  </button>
                </li>
              );
            })}
          </ul>
          <p role="status" className="mt-3 min-h-[3em]">
            {planted.length === 0
              ? t("Your garden is waiting for the first seed.")
              : planted.length === HABITS.length
                ? t("The whole garden is in bloom. Now tell a friend.")
                : t("{count} of {total} planted. Your garden stays in this browser.", { count: planted.length, total: HABITS.length })}
          </p>
        </div>
      </div>
      <Garden planted={planted} close className="-mb-px mt-6 h-[17rem] md:hidden" />
      <Garden planted={planted} className="-mb-px mt-10 hidden h-[21rem] md:block lg:mt-4" />
    </section>
  );
}

const PATHS: { icon: IconName; title: string; text: string; action: string; href: string; style: string }[] = [
  {
    icon: "camera",
    title: "Not sure what it is?",
    text: "Take a photo. EcoScan names the material and explains how to reuse, recycle or throw it away.",
    action: "Open EcoScan",
    href: "/ai-scan",
    style: "bg-[#ffc83d] text-[#12301d]",
  },
  {
    icon: "sprout",
    title: "Done with something?",
    text: "Short guides on where each material goes next, and a quiz to check what you know.",
    action: "Read the guides",
    href: "/education",
    style: "bg-[#ffb8a0] text-[#12301d]",
  },
  {
    icon: "bag",
    title: "Want to try the store?",
    text: "EcoShop’s own products have cart, Pix, cards, receipts and tracking. It is a simulation, so nothing is charged.",
    action: "Open the store",
    href: "/products?store=1",
    style: "bg-[#0f3d26] text-white",
  },
];

export default function HomePage() {
  const { data: productsData, loading, error } = useListProducts(1, 8);
  const { data: categoriesData } = useListCategories();
  const categories = categoriesData?.categories ?? [];
  const total = productsData?.total ?? 0;
  // The shelf starts with products that name their material.
  const shelf = [...(productsData?.products ?? [])].sort((a, b) => Number(!materialOf(a)) - Number(!materialOf(b))).slice(0, 4);

  useScrollReveal();

  return (
    <main>
      <Hero />

      <section id="products" className="on-deep bg-[var(--color-hill-1)] text-white">
        <div className="container-eco pb-20 pt-10 md:pb-24">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <div>
              <h2 className="section-title">{t("Products with nothing to hide")}</h2>
              <p className="mt-3 max-w-[36em] text-lg">
                {t("The material comes first, then who makes it and which certificates it holds. You decide with the facts in hand.")}
              </p>
            </div>
            <Link href="/products" className="btn-light">
              {total > 0 ? t("All {total} products", { total }) : t("All products")}
            </Link>
          </div>

          {error ? (
            <div className="text-[var(--color-text-primary)]">
              <ErrorNotice title="The products did not load">
                <p>{t(error)}</p>
                <button type="button" onClick={() => window.location.reload()} className="inline-link min-h-[44px]">
                  {t("Try again")}
                </button>
              </ErrorNotice>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {loading && Array.from({ length: 4 }, (_, i) => <TagSkeleton key={i} />)}
              {shelf.map((p) => (
                <ProductTag key={p.id} product={p} />
              ))}
            </div>
          )}
          {!loading && !error && shelf.length === 0 && <p>{t("No products yet.")}</p>}
        </div>
      </section>

      <section className="container-eco py-16 md:py-20">
        <h2 className="section-title mb-8 max-w-[16em]">{t("A better choice does not end at the checkout")}</h2>
        <ul className="grid gap-5 lg:grid-cols-3">
          {PATHS.map((p) => (
            <li key={p.href} className={`flex flex-col items-start rounded-[28px] p-7 ${p.style}`}>
              <Icon name={p.icon} size={40} />
              <h3 className="mt-5 text-3xl">{t(p.title)}</h3>
              <p className="mb-6 mt-2 text-lg">{t(p.text)}</p>
              <Link
                href={p.href}
                className="mt-auto inline-flex min-h-[48px] items-center rounded-full border-2 border-current px-5 font-bold hover:bg-white hover:text-[#12301d]"
              >
                {t(p.action)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {categories.length > 0 && (
        <section className="container-eco pb-16 md:pb-20">
          <h2 className="section-title mb-6">{t("What do you want to change first?")}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <Link href={`/products?categoryId=${cat.id}`} className="panel group flex h-full items-center gap-5 p-6 hover:border-[var(--color-primary)]">
                  <span className="min-w-0 flex-1">
                    <span className="block text-2xl font-extrabold group-hover:underline">{t(cat.name)}</span>
                    <span className="text-[var(--color-text-secondary)]">{t(cat.description)}</span>
                  </span>
                  <Icon name="right" size={26} className="text-[var(--color-link)]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="band">
        <div className="container-eco py-16 text-center md:py-20">
          <h2 className="headline mx-auto max-w-[14em] !text-[clamp(2.25rem,5vw,4rem)]">{t("One person is a start. You are not the only one.")}</h2>
          <p className="mx-auto mb-8 mt-5 max-w-[34em] text-xl">
            {t("Create an account to keep favorites, follow orders and ask the sustainability chat anything.")}
          </p>
          <Link href="/sign-in" className="btn-primary">
            {t("Join EcoShop")}
          </Link>
        </div>
      </section>
    </main>
  );
}
