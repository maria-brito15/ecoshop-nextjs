// State of the site header: scroll, theme, session and cart.
import { useCallback, useEffect, useState } from "react";
import { fetchSession, type SessionUser } from "@/lib/hooks/session";
import type { Cart } from "@/types/store";
import type { NotificationsResponse } from "@/types/notification";
import { CART_CHANGED, NOTICES_CHANGED } from "../store/client";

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

/** A number of the header; asked only when someone is signed in, and again on each `event`. */
function useCount<T>(signedIn: boolean, url: string, event: string, read: (data: T) => number) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!signedIn) return setCount(0);
    const load = () =>
      void fetch(url, { credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: T | null) => data && setCount(read(data)))
        .catch(() => {});
    load();
    window.addEventListener(event, load);
    return () => window.removeEventListener(event, load);
  }, [signedIn, url, event, read]);
  return count;
}

const units = (data: { cart: Cart }) => data.cart.count;
const unreadNotices = (data: NotificationsResponse) => data.unread;
export const useCartCount = (signedIn: boolean) => useCount(signedIn, "/api/cart", CART_CHANGED, units);
export const useUnread = (signedIn: boolean) => useCount(signedIn, "/api/notifications", NOTICES_CHANGED, unreadNotices);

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
