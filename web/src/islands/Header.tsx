// Site header (specs 017 and 018): navigation, session menu and theme toggle.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { UserType } from "@/types/api";
import { fetchSession, endClientSession } from "@/lib/hooks/session";
import type { Cart } from "@/types/store";
import Icon from "./parts/Icon";
import { CART_CHANGED } from "./parts/store/client";

type SessionUser = {
  id: number;
  name: string;
  email: string;
  type: UserType;
};

const NAV_ITEMS = [
  { label: "Home", href: "/", page: "home" },
  { label: "Products", href: "/products", page: "products" },
  { label: "Education", href: "/education", page: "education" },
  { label: "EcoScan", href: "/ai-scan", page: "ecoscan" },
  { label: "About", href: "/about", page: "about" },
] as const;

const STORAGE_KEY = "ecoShopTheme";

function useScrolled(threshold = 50) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > threshold);
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, [threshold]);

  return scrolled;
}

function applyDarkClass(dark: boolean) {
  document.documentElement.classList.toggle("dark-mode", dark);
}

function useDarkMode() {
  const [isDark, setIsDark] = useState(false);

  // public/theme.js already applied the saved theme before the first paint.
  useEffect(() => {
    setIsDark(localStorage.getItem(STORAGE_KEY) === "true");
    const handler = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.newValue === null) return;
      setIsDark(e.newValue === "true");
      applyDarkClass(e.newValue === "true");
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    applyDarkClass(next);
    localStorage.setItem(STORAGE_KEY, String(next));
  }

  return { isDark, toggle };
}

/** Units in the cart; asked only when someone is signed in. */
function useCartCount(signedIn: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!signedIn) return setCount(0);
    const load = () =>
      void fetch("/api/cart", { credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { cart: Cart } | null) => data && setCount(data.cart.count))
        .catch(() => {});
    load();
    window.addEventListener(CART_CHANGED, load);
    return () => window.removeEventListener(CART_CHANGED, load);
  }, [signedIn]);
  return count;
}

const ACCOUNT_ITEMS = [
  { label: "My orders", href: "/orders", icon: "box" },
  { label: "Favorites", href: "/favorites", icon: "heart" },
  { label: "Addresses", href: "/addresses", icon: "pin" },
  { label: "My profile", href: "/profile", icon: "user" },
] as const;

function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = () => {
    setLoading(true);
    fetchSession()
      .then((user) => setUser(user))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
  }, []);

  return { user, loading, refresh };
}

export default function Header() {
  const scrolled = useScrolled();
  const { isDark, toggle } = useDarkMode();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { user, loading, refresh } = useSession();
  const cartCount = useCartCount(user !== null);

  useEffect(() => {
    refresh();
  }, [pathname]);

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
    refresh();
    setProfileMenuOpen(false);
    router.push("/");
  }

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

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
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`nav-link ${isActive(item.href) ? "active" : ""}`}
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
              onClick={() => setMobileOpen(false)}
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
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`stitch py-4 text-3xl font-black tracking-[-0.03em] ${isActive(item.href) ? "text-[var(--color-link)]" : ""}`}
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
              <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                Sign out
              </button>
            ) : (
              <Link href="/sign-in" className="btn-primary w-full">
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
