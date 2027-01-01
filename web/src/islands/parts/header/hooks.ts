// State of the site header: scroll, theme, session and cart.
import { useCallback, useEffect, useState } from "react";
import { fetchSession, type SessionUser } from "@/lib/hooks/session";
import type { Cart } from "@/types/store";
import { CART_CHANGED } from "../store/client";

const STORAGE_KEY = "ecoShopTheme";

export function useScrolled(threshold = 50) {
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

export function useDarkMode() {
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
export function useCartCount(signedIn: boolean) {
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

/** Who is signed in, asked again on every page change. */
export function useSession(pathname: string) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setUser(await fetchSession());
    setLoading(false);
  }, []);
  useEffect(() => void refresh(), [refresh, pathname]);

  return { user, loading, refresh };
}
