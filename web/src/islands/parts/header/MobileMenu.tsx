// Full-screen navigation of small screens.
import Link from "next/link";
import { useEffect } from "react";
import type { SessionUser } from "@/lib/hooks/session";
import Icon from "../Icon";
import Logo from "../Logo";
import { ACCOUNT_ITEMS, NAV_ITEMS, isActive } from "./items";
import { t } from "../../../i18n";

interface Props {
  pathname: string;
  user: SessionUser | null;
  onClose: () => void;
  onLogout: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export default function MobileMenu({ pathname, user, onClose, onLogout, isDark, onToggleTheme }: Props) {
  // The page behind does not scroll while the menu is open.
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Navigation menu")}
      className="fixed inset-0 z-[9999] flex flex-col overflow-y-auto bg-[var(--color-band)] lg:hidden"
    >
      <div className="container-eco flex h-[var(--spacing-header)] shrink-0 items-center justify-between">
        <Logo />
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label={t("Close menu")}
          className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#0f3d26] text-white"
        >
          <Icon name="close" />
        </button>
      </div>
      <nav aria-label={t("Main")} className="container-eco flex flex-1 flex-col py-4">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className={`stitch py-4 text-3xl font-black tracking-[-0.03em] ${isActive(pathname, item.href) ? "text-[var(--color-link)]" : ""}`}
          >
            {t(item.label)}
          </Link>
        ))}
        {user &&
          ACCOUNT_ITEMS.map((item) => (
            <Link key={item.href} href={item.href} className="stitch py-4 text-3xl font-black tracking-[-0.03em]">
              {t(item.label)}
            </Link>
          ))}
        {user?.type === "ADMIN" && (
          <Link href="/dashboard" className="stitch py-4 text-3xl font-black tracking-[-0.03em]">
            {t("Admin panel")}
          </Link>
        )}
      </nav>
      <div className="container-eco grid gap-3 pb-8">
        <button type="button" onClick={onToggleTheme} className="btn-secondary w-full sm:hidden">
          <Icon name={isDark ? "sun" : "moon"} /> {isDark ? t("Enable light mode") : t("Enable dark mode")}
        </button>
        {user ? (
          <button type="button" onClick={onLogout} className="btn-secondary w-full">
            {t("Sign out")}
          </button>
        ) : (
          <Link href="/sign-in" className="btn-primary w-full">
            {t("Sign in")}
          </Link>
        )}
      </div>
    </div>
  );
}
