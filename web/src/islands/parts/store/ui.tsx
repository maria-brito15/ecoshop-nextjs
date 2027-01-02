// Pieces shared by the pages of the simulated store (spec 019).
import type { ReactNode } from "react";
import type { OrderStatus, PaymentMethod, StoreOrder } from "@/types/store";
import { formatPrice, materialOf } from "../../../lib/material";
import { usePathname } from "next/navigation";
import Icon from "../Icon";
import { locale, t } from "../../../i18n";

/** REQ-SHOP-18: on every screen of the store. */
export function SimulationNotice() {
  return (
    <p className="mb-8 flex items-start gap-3 rounded-[20px] bg-[#0f3d26] px-4 py-3 text-white">
      <Icon name="tag" className="mt-0.5 text-[#c8ee8f]" />
      <span>
        <strong>{t("This store is a simulation.")}</strong> {t("Nothing is charged or delivered, and it never asks for your real card or address.")}
      </span>
    </p>
  );
}

const ACCOUNT = [
  { href: "/orders", label: "My orders" },
  { href: "/favorites", label: "Favorites" },
  { href: "/notifications", label: "Notifications" },
  { href: "/addresses", label: "Addresses" },
  { href: "/profile", label: "My account" },
];

export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label={t("Account")} className="flex gap-1 overflow-x-auto">
      {ACCOUNT.map(({ href, label }) => (
        <a key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={`nav-link ${pathname === href ? "active" : ""}`}>
          {t(label)}
        </a>
      ))}
    </nav>
  );
}

export function StorePage({ title, lead, account, children }: { title: ReactNode; lead?: ReactNode; account?: boolean; children: ReactNode }) {
  return (
    <main className="min-h-screen pb-20">
      <div className="band">
        <div className={`container-eco pt-8 md:pt-12 ${account ? "pb-3" : "pb-8 md:pb-10"}`}>
          <h1 className="headline !text-[clamp(2.5rem,6vw,4.5rem)]">{title}</h1>
          {lead && <div className="mt-3 text-lg">{lead}</div>}
          {account && (
            <div className="-ml-3 mt-5">
              <AccountNav />
            </div>
          )}
        </div>
      </div>
      <div className="container-eco pt-8">{children}</div>
    </main>
  );
}

export function Loading({ what }: { what: string }) {
  return (
    <p className="py-10 text-xl" role="status">
      {t("Loading")} {what}
    </p>
  );
}

export function Thumb({ product, size = "h-20 w-20" }: { product: { name: string; description?: string | null; photoUrl?: string | null }; size?: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-[14px] ${size} swatch-${materialOf(product)?.swatch ?? "blank"}`}>
      {product.photoUrl && <img src={product.photoUrl} alt="" className="h-full w-full object-cover" />}
    </span>
  );
}

export function Quantity({ value, max, disabled, label, onChange }: { value: number; max: number; disabled?: boolean; label: string; onChange: (n: number) => void }) {
  const button = "grid h-11 w-11 place-items-center text-xl font-bold hover:bg-[var(--color-bg-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div role="group" aria-label={t("Quantity of {label}", { label })} className="inline-flex items-center rounded-[14px] border-2 border-[var(--color-border-hover)] bg-[var(--color-bg-surface)]">
      <button type="button" className={button} aria-label={t("One less")} disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span aria-live="polite" className="w-9 text-center font-extrabold">
        {value}
      </span>
      <button type="button" className={button} aria-label={t("One more")} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}

export function Totals({ rows, total }: { rows: [string, string][]; total: number }) {
  return (
    <dl>
      {rows.map(([key, value]) => (
        <div key={key} className="flex justify-between gap-4 py-1.5">
          <dt>{t(key)}</dt>
          <dd className="font-bold">{t(value)}</dd>
        </div>
      ))}
      <div className="stitch mt-3 flex items-baseline justify-between gap-4 border-[var(--color-border-hover)] pt-3">
        <dt className="text-lg font-extrabold">{t("Total")}</dt>
        <dd className="text-3xl font-black tracking-[-0.02em]">{formatPrice(total)}</dd>
      </div>
    </dl>
  );
}

export const orderTotals = (o: StoreOrder): [string, string][] => [
  ["Products", formatPrice(o.subtotal)],
  [o.shippingMethod === "EXPRESS" ? "Express shipping" : "Standard shipping", o.shipping === 0 ? "Free" : formatPrice(o.shipping)],
];

export const METHOD_NAMES: Record<PaymentMethod, string> = { PIX: "Pix", CARD: "Card", PAYPAL: "PayPal", BOLETO: "Boleto" };

const STATUS: Record<OrderStatus, { label: string; style: string }> = {
  PENDING_PAYMENT: { label: "Waiting for payment", style: "bg-[#ffe2a8] text-[#4d2c00]" },
  PAID: { label: "Paid", style: "bg-[#0f3d26] text-white dark:bg-[#c8ee8f] dark:text-[#0f3d26]" },
  SHIPPED: { label: "On its way", style: "bg-[#0f3d26] text-white dark:bg-[#c8ee8f] dark:text-[#0f3d26]" },
  DELIVERED: { label: "Delivered", style: "bg-[#cdeee4] text-[#0d4537]" },
  CANCELED: { label: "Canceled", style: "bg-[#ffd9d5] text-[#8a1610]" },
  EXPIRED: { label: "Expired", style: "bg-[#ffd9d5] text-[#8a1610]" },
};

export function StatusChip({ status }: { status: OrderStatus }) {
  const { label, style } = STATUS[status];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold ${style}`}>{t(label)}</span>;
}

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
export const dateTime = (iso: string): string =>
  new Date(iso).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
