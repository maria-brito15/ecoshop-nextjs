// Admin panel. Route: "/dashboard", ADMIN only: the page guard protects it and every API
// operation checks the role again (ADR-0017). Each tab is a section in parts/admin.
import { useState } from "react";
import Icon, { type IconName } from "./parts/Icon";
import BrandsSection from "./parts/admin/BrandsSection";
import CategoriesSection from "./parts/admin/CategoriesSection";
import CertificatesSection from "./parts/admin/CertificatesSection";
import ProductsSection from "./parts/admin/ProductsSection";
import AdminOrders from "./parts/store/AdminOrders";
import { t } from "../i18n";

type Tab = "orders" | "products" | "categories" | "brands" | "certificates";

const TAB_CONFIG: Record<Tab, { label: string; icon: IconName; desc: string }> = {
  orders: { label: "Orders", icon: "bag", desc: "Follow the simulated orders" },
  products: {
    label: "Products",
    icon: "box",
    desc: "Manage the product catalog",
  },
  categories: {
    label: "Categories",
    icon: "tag",
    desc: "Organize products into categories",
  },
  brands: { label: "Brands", icon: "store", desc: "Manage partner brands" },
  certificates: {
    label: "Certificates",
    icon: "seal",
    desc: "Manage sustainability certifications",
  },
};

export default function DashboardPage() {
  const [tab, setTab] = useState<Tab>("products");

  const tabs = Object.entries(TAB_CONFIG) as [Tab, (typeof TAB_CONFIG)[Tab]][];

  return (
    <main className="min-h-screen">
      <div className="band">
        <div className="container-eco pt-7">
          <h1 className="text-4xl font-extrabold tracking-[-0.02em] md:text-5xl">{t(TAB_CONFIG[tab].label)}</h1>
          <p className="mt-1 text-lg">{t(TAB_CONFIG[tab].desc)}</p>
          <div role="group" aria-label={t("What to manage")} className="mt-5 flex gap-1 overflow-x-auto">
            {tabs.map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
                className={`flex min-h-[48px] shrink-0 items-center gap-2 rounded-t-[10px] px-4 font-bold ${
                  tab === key ? "bg-[var(--color-bg-body)]" : "hover:bg-black/10"
                }`}
              >
                <Icon name={cfg.icon} size={18} />
                {t(cfg.label)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container-eco py-8">
        {tab === "orders" && <AdminOrders />}
        {tab === "products" && <ProductsSection />}
        {tab === "categories" && <CategoriesSection />}
        {tab === "brands" && <BrandsSection />}
        {tab === "certificates" && <CertificatesSection />}
      </div>
    </main>
  );
}
