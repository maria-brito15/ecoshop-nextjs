// Replaces web/src/shims/next-navigation.ts: same hooks, over the addresses of the static site.
import { useSyncExternalStore } from "react";
import { appPath, go } from "@/demo/navigation";

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  document.addEventListener("astro:after-swap", cb);
  return () => {
    window.removeEventListener("popstate", cb);
    document.removeEventListener("astro:after-swap", cb);
  };
};

export const usePathname = (): string => useSyncExternalStore(subscribe, appPath, () => "");

export function useSearchParams(): URLSearchParams {
  return new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search, () => ""));
}

const router = {
  push: go,
  replace: go,
  refresh: () => window.location.reload(),
  back: () => window.history.back(),
  forward: () => window.history.forward(),
  prefetch: (_href: string) => {},
};
export const useRouter = () => router;
