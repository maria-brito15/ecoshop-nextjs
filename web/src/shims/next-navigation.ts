// Stand-in for next/navigation in the Astro islands (spec 017). Navigation is a full
// page load, since every page is its own Astro route.
import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};

/** Current path. The server snapshot is "" so hydration never mismatches. */
export function usePathname(): string {
  return useSyncExternalStore(subscribe, () => window.location.pathname, () => "");
}

export function useSearchParams(): URLSearchParams {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  return new URLSearchParams(search);
}

const router = {
  push: (href: string) => window.location.assign(href),
  replace: (href: string) => window.location.replace(href),
  refresh: () => window.location.reload(),
  back: () => window.history.back(),
  forward: () => window.history.forward(),
  prefetch: (_href: string) => {},
};

export function useRouter() {
  return router;
}
