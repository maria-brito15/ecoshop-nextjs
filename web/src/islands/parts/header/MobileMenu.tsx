// Full-screen navigation of small screens.
import Link from "next/link";
import { useEffect } from "react";
import type { SessionUser } from "@/lib/hooks/session";
import Icon from "../Icon";
import { ACCOUNT_ITEMS, NAV_ITEMS, isActive } from "./items";

interface Props {
  pathname: string;
  user: SessionUser | null;
  onClose: () => void;
  onLogout: () => void;
}

export default function MobileMenu({ pathname, user, onClose, onLogout }: Props) {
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
      aria-label="Navigation menu"
      className="fixed inset-0 z-[9999] flex flex-col overflow-y-auto bg-[var(--color-band)] lg:hidden"
    >
      <div className="container-eco flex h-[var(--spacing-header)] shrink-0 items-center justify-between">
        <span className="text-[1.65rem] font-black tracking-[-0.035em]">EcoShop</span>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Close menu"
          className="grid h-11 w-11 place-items-center rounded-[6px] bg-[#35102f] text-white"
        >
          <Icon name="close" />
        </button>
      </div>
      <nav aria-label="Main" className="container-eco flex flex-1 flex-col py-4">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className={`stitch py-4 text-3xl font-black tracking-[-0.03em] ${isActive(pathname, item.href) ? "text-[var(--color-link)]" : ""}`}
          >
            {item.label}
          </Link>
        ))}
        {user &&
          ACCOUNT_ITEMS.map((item) => (
            <Link key={item.href} href={item.href} className="stitch py-4 text-3xl font-black tracking-[-0.03em]">
              {item.label}
            </Link>
          ))}
        {user?.type === "ADMIN" && (
          <Link href="/dashboard" className="stitch py-4 text-3xl font-black tracking-[-0.03em]">
            Admin panel
          </Link>
        )}
      </nav>
      <div className="container-eco pb-8">
        {user ? (
          <button type="button" onClick={onLogout} className="btn-secondary w-full">
            Sign out
          </button>
        ) : (
          <Link href="/sign-in" className="btn-primary w-full">
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}
