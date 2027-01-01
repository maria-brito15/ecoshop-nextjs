// Site header (specs 017 and 018): navigation, session menu and theme toggle.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { endClientSession } from "@/lib/hooks/session";
import Icon from "./parts/Icon";
import MobileMenu from "./parts/header/MobileMenu";
import { useCartCount, useDarkMode, useScrolled, useSession } from "./parts/header/hooks";
import { ACCOUNT_ITEMS, NAV_ITEMS, isActive } from "./parts/header/items";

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

  const menuItem =
    "flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left font-semibold hover:bg-[var(--color-bg-surface-hover)]";

  return (
    <>
      <header className={`main-header ${scrolled ? "scrolled" : ""}`}>
        <div className="container-eco flex h-full items-center gap-3">
          <Link href="/" className="mr-auto text-[1.65rem] font-black tracking-[-0.035em]">
            EcoShop
          </Link>

          <nav aria-label="Main" className="hidden items-center lg:flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={`nav-link ${isActive(pathname, item.href) ? "active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            onClick={toggle}
            aria-label={isDark ? "Enable light mode" : "Enable dark mode"}
            title={isDark ? "Enable light mode" : "Enable dark mode"}
            className="grid h-11 w-11 place-items-center rounded-[6px] hover:bg-black/10"
          >
            <Icon name={isDark ? "sun" : "moon"} />
          </button>

          <Link
            href="/cart"
            aria-label={cartCount > 0 ? `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Cart"}
            className="relative grid h-11 w-11 place-items-center rounded-[6px] hover:bg-black/10"
          >
            <Icon name="bag" size={22} />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 min-w-[20px] rounded-full bg-[#c2185b] px-1 text-center text-sm font-bold leading-5 text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {!loading &&
            (user ? (
              <div ref={profileRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-label="Profile menu"
                  aria-expanded={profileMenuOpen}
                  title={user.name}
                  className="flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[#35102f] px-4 font-bold text-white"
                >
                  <span className="max-w-[110px] truncate">{user.name.split(" ")[0]}</span>
                  <Icon name="chevron" size={16} />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-full z-[9997] mt-2 w-60 overflow-hidden rounded-[10px] border-2 border-[var(--color-text-primary)] bg-[var(--color-bg-surface)]">
                    <div className="border-b-2 border-dashed border-[var(--color-border-hover)] px-4 py-3">
                      <p className="truncate font-bold">{user.name}</p>
                      <p className="truncate text-sm text-[var(--color-text-secondary)]">{user.email}</p>
                    </div>
                    {ACCOUNT_ITEMS.map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setProfileMenuOpen(false)} className={menuItem}>
                        <Icon name={item.icon} size={18} /> {item.label}
                      </Link>
                    ))}
                    {user.type === "ADMIN" && (
                      <Link href="/dashboard" onClick={() => setProfileMenuOpen(false)} className={menuItem}>
                        <Icon name="grid" size={18} /> Admin panel
                      </Link>
                    )}
                    <button type="button" onClick={handleLogout} className={`${menuItem} text-[var(--color-error)]`}>
                      <Icon name="exit" size={18} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/sign-in"
                className="hidden min-h-[44px] items-center rounded-[6px] bg-[#35102f] px-5 font-bold text-white hover:bg-[#5a2150] sm:inline-flex"
              >
                Sign in
              </Link>
            ))}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            className="grid h-11 w-11 place-items-center rounded-[6px] bg-[#35102f] text-white lg:hidden"
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <MobileMenu pathname={pathname} user={user} onClose={() => setMobileOpen(false)} onLogout={handleLogout} />
      )}
    </>
  );
}
