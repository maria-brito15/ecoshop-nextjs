// Addresses of the static site. GitHub Pages serves files under a base path, and a product or
// order created in the browser has no file of its own, so its id travels in the query.
import { navigate } from "astro:transitions/client";

export const BASE: string = import.meta.env.BASE_URL.replace(/\/$/, "");
/** The Portuguese site lives in /pt and shares the database engine with the English one. */
export const ROOT = BASE.replace(/\/pt$/, "");

/** `/orders/3/receipt` becomes `/base/orders/receipt/?id=3`. */
export function toFile(href: string): string {
  if (!href.startsWith("/") || href.startsWith("//") || href === BASE || href.startsWith(`${BASE}/`)) return href;
  if (href.startsWith("/data_photos/")) return ROOT + href; // the 404 page opens it
  const [, path, query = "", hash = ""] = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(href)!;
  const page = /^\/(products|orders)\/([^/]+)(?:\/(receipt))?\/?$/.exec(path);
  if (page) return `${BASE}/${page[1]}/${page[3] ?? "view"}/?id=${page[2]}${query.replace("?", "&")}${hash}`;
  return `${BASE}${path.replace(/\/$/, "")}/${query}${hash}`;
}

/** The address the app knows, from the current page. */
export function appPath(): string {
  const path = location.pathname.slice(BASE.length).replace(/\/$/, "") || "/";
  const page = /^\/(products|orders)\/(view|receipt)$/.exec(path);
  if (!page) return path;
  const id = new URLSearchParams(location.search).get("id") ?? "";
  return `/${page[1]}/${id}${page[2] === "receipt" ? "/receipt" : ""}`;
}

export const go = (href: string): void => void navigate(toFile(href));
