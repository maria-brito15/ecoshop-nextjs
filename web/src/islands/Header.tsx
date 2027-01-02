// Site header (specs 017 and 018): navigation, session menu and theme toggle.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { endClientSession } from "@/lib/hooks/session";
import Icon from "./parts/Icon";
import LanguageButton from "./parts/LanguageButton";
import Logo from "./parts/Logo";
import MobileMenu from "./parts/header/MobileMenu";
import { useCartCount, useUnread, useDarkMode, useScrolled, useSession } from "./parts/header/hooks";
import { ACCOUNT_ITEMS, NAV_ITEMS, isActive } from "./parts/header/items";
import { t } from "../i18n";

export default function Header() {
  const scrolled = useScrolled();
  const { isDark, toggle } = useDarkMode();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { user, loading, refresh } = useSession(pathname);
  const cartCount = useCartCount(user !== null);
  const unread = useUnread(user !== null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setProfileMenuOpen(false);
      setMobileOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  async function handleLogout() {
    await endClientSession();
    await refresh();
    setMobileOpen(false);
    setProfileMenuOpen(false);
    router.push("/");
  }

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const badge = "absolute right-0 top-0 min-w-[20px] rounded-full bg-[#15803d] px-1 text-center text-sm font-bold leading-5 text-white";
  const menuItem =
    "flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left font-semibold hover:bg-[var(--color-bg-surface-hover)]";

  return (
    <>
      <header className={`main-header ${scrolled ? "scrolled" : ""}`}>
        <div className="container-eco flex h-full items-center gap-3">
          <Link href="/" className="mr-auto">
            <Logo />
          </Link>

          <nav aria-label={t("Main")} className="hidden items-center lg:flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={`nav-link ${isActive(pathname, item.href) ? "active" : ""}`}
              >
                {t(item.label)}
              </Link>
            ))}
          </nav>

          <LanguageButton />
          <button
            type="button"
            onClick={toggle}
            aria-label={isDark ? t("Enable light mode") : t("Enable dark mode")}
            title={isDark ? t("Enable light mode") : t("Enable dark mode")}
            className="hidden h-11 w-11 place-items-center rounded-[14px] hover:bg-black/10 sm:grid"
          >
            <Icon name={isDark ? "sun" : "moon"} />
          </button>

          {user && (
            <Link
              href="/notifications"
              aria-label={unread > 0 ? t(unread === 1 ? "Notifications, {unread} new one" : "Notifications, {unread} new", { unread }) : t("Notifications")}
              className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-black/10"
            >
              <Icon name="bell" size={22} />
              {unread > 0 && <span className={badge}>{unread}</span>}
            </Link>
          )}

          <Link
            href="/cart"
            aria-label={cartCount > 0 ? t(cartCount === 1 ? "Cart, {count} item" : "Cart, {count} items", { count: cartCount }) : t("Cart")}
            className="relative grid h-11 w-11 place-items-center rounded-[14px] hover:bg-black/10"
          >
            <Icon name="bag" size={22} />
            {cartCount > 0 && (
              <span className={badge}>{cartCount}</span>
            )}
          </Link>

          {!loading &&
            (user ? (
              <div ref={profileRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-label={t("Profile menu")}
                  aria-expanded={profileMenuOpen}
                  title={user.name}
                  className="flex min-h-[44px] items-center gap-2 rounded-[14px] bg-[#0f3d26] px-4 font-bold text-white"
                >
                  <span className="max-w-[110px] truncate">{user.name.split(" ")[0]}</span>
                  <Icon name="chevron" size={16} />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-full z-[9997] mt-2 w-60 overflow-hidden rounded-[20px] border-2 border-[var(--color-text-primary)] bg-[var(--color-bg-surface)]">
                    <div className="border-b-2 border-dashed border-[var(--color-border-hover)] px-4 py-3">
                      <p className="truncate font-bold">{user.name}</p>
                      <p className="truncate text-sm text-[var(--color-text-secondary)]">{user.email}</p>
                    </div>
                    {ACCOUNT_ITEMS.map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setProfileMenuOpen(false)} className={menuItem}>
                        <Icon name={item.icon} size={18} /> {t(item.label)}
                      </Link>
                    ))}
                    {user.type === "ADMIN" && (
                      <Link href="/dashboard" onClick={() => setProfileMenuOpen(false)} className={menuItem}>
                        <Icon name="grid" size={18} /> {t("Admin panel")}
                      </Link>
                    )}
                    <button type="button" onClick={handleLogout} className={`${menuItem} text-[var(--color-error)]`}>
                      <Icon name="exit" size={18} /> {t("Sign out")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/sign-in"
                className="hidden min-h-[44px] items-center rounded-[14px] bg-[#0f3d26] px-5 font-bold text-white hover:bg-[#1b5a3a] sm:inline-flex"
              >
                {t("Sign in")}
              </Link>
            ))}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={t("Open menu")}
            aria-expanded={mobileOpen}
            className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#0f3d26] text-white lg:hidden"
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <MobileMenu pathname={pathname} user={user} onClose={() => setMobileOpen(false)} onLogout={handleLogout} isDark={isDark} onToggleTheme={toggle} />
      )}
    </>
  );
}
