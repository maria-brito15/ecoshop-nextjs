// Guide of the static demo. Route: "/demo". It exists only in the GitHub Pages build.
import { useState } from "react";
import DemoAccounts, { enter, useReady, type ACCOUNTS } from "./DemoAccounts";
import { t } from "../i18n";

type Stop = { title: string; text: string; href: string; as?: keyof typeof ACCOUNTS };

const TOUR: { title: string; stops: Stop[] }[] = [
  {
    title: "Buy something",
    stops: [
      { title: "The store", text: "The 8 products of the EcoShop brand, the ones that can be bought.", href: "/products?store=1" },
      { title: "Cart and checkout", text: "Pick a quantity, a generated address, the shipping and a payment method.", href: "/products/11", as: "customer" },
      { title: "My orders", text: "One delivered and one on its way. Open one to see the tracking and the receipt.", href: "/orders", as: "customer" },
      { title: "Favorites", text: "Products of any brand.", href: "/favorites", as: "customer" },
      { title: "Addresses", text: "Made up by the store. Generate another one.", href: "/addresses", as: "customer" },
    ],
  },
  {
    title: "Run the store",
    stops: [
      { title: "Admin panel", text: "Orders, products, stock, categories, brands and certificates.", href: "/dashboard", as: "admin" },
    ],
  },
  {
    title: "Everything else",
    stops: [
      { title: "Catalog", text: "Search, filters by category, brand and price, and sorting.", href: "/products" },
      { title: "EcoScan", text: "Send a photo and see an example result. This demo does not look at the photo.", href: "/ai-scan", as: "customer" },
      { title: "Education", text: "Guides on where each material goes, and a quiz.", href: "/education" },
      { title: "My account", text: "Name, email, password, notifications and language.", href: "/profile", as: "customer" },
      { title: "Notifications", text: "Updates on the orders and the favorites. Ship an order and see one arrive.", href: "/notifications", as: "customer" },
    ],
  },
];

export default function DemoPage() {
  const ready = useReady();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function visit(stop: Stop) {
    setBusy(stop.title);
    setProblem(stop.as ? await enter(stop.as, stop.href) : null);
    setBusy(null);
  }

  async function startOver() {
    setBusy("reset");
    await fetch("/api/health"); // makes sure the database is open
    const { forgetDatabase } = await import("@/demo/database");
    await forgetDatabase();
    for (const key of ["ecoshop-demo-cookies", "ecoshop-demo-redis", "ecoshop_history", "ecoshop_habits"]) localStorage.removeItem(key);
    indexedDB.deleteDatabase("ecoshop-demo-photos");
    location.reload();
  }

  return (
    <main className="min-h-screen pb-20">
      <div className="band">
        <div className="container-eco pb-10 pt-8 md:pb-14 md:pt-12">
          <h1 className="headline !text-[clamp(2.5rem,6vw,4.75rem)]">{t("Try the whole store")}</h1>
          <p className="mb-7 mt-5 max-w-[38em] text-xl">
            {t("Two sample accounts are ready. Everything you do stays in this browser, and nothing is charged or delivered.")}
          </p>
          <DemoAccounts next="" />
        </div>
      </div>

      <div className="container-eco pt-12">
        {problem && <p role="alert" className="mb-6 font-bold text-[var(--color-error)]">{t(problem)}</p>}
        {TOUR.map(({ title, stops }) => (
          <section key={title} className="mb-14">
            <h2 className="section-title mb-5">{title}</h2>
            <ul>
              {stops.map((stop) => (
                <li key={stop.title} className="stitch grid items-center gap-x-8 gap-y-2 border-[var(--color-border-hover)] py-5 md:grid-cols-[1fr_2fr_11rem]">
                  <h3 className="text-2xl">{t(stop.title)}</h3>
                  <p className="text-[var(--color-text-secondary)]">{t(stop.text)}</p>
                  {stop.as ? (
                    <button type="button" className="btn-secondary justify-self-start md:justify-self-end" disabled={!ready || busy !== null} onClick={() => visit(stop)}>
                      {busy === stop.title ? t("Opening") : stop.as === "admin" ? t("Open as admin") : t("Open as John")}
                    </button>
                  ) : (
                    <a href={stop.href} className="btn-secondary justify-self-start md:justify-self-end">
                      {t("Open")}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="panel p-7 md:p-10">
          <h2 className="section-title mb-4">{t("How this works without a server")}</h2>
          <div className="grid max-w-[44em] gap-4 text-lg">
            <p>
              {t("EcoShop needs a server for its API, PostgreSQL and Redis, and keeping one online costs money. GitHub Pages is free but only serves files. So here the API and the database run inside the page.")}
            </p>
            <p>
              {t("The pages, the API routes, the business rules, the migrations and the sample data are the ones in the repository. The database is PostgreSQL compiled for the browser.")}
            </p>
            <p>
              {t("What is replaced: Redis, by a small version in memory; the vision model and the chat, by written examples; and the folder of uploaded photos, by the storage of this browser.")}
            </p>
            <p>
              <a href="https://github.com/maria-brito15/ecoshop-nextjs" className="inline-link">
                {t("See the code")}
              </a>
            </p>
          </div>
          <button type="button" className="btn-secondary mt-6" disabled={!ready || busy !== null} onClick={startOver}>
            {busy === "reset" ? t("One moment") : t("Start over with the sample data")}
          </button>
        </section>
      </div>
    </main>
  );
}
