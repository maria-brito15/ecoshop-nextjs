// Stand-in for next/link in the Astro islands (spec 017): a plain anchor.
import { forwardRef, type AnchorHTMLAttributes } from "react";

type Href = string | { pathname?: string; query?: Record<string, string | number> };

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: Href;
  prefetch?: boolean | null;
  replace?: boolean;
  scroll?: boolean;
  shallow?: boolean;
}

function toHref(href: Href): string {
  if (typeof href === "string") return href;
  const query = href.query
    ? "?" + new URLSearchParams(Object.entries(href.query).map(([k, v]) => [k, String(v)])).toString()
    : "";
  return (href.pathname ?? "") + query;
}

const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, prefetch: _p, replace: _r, scroll: _s, shallow: _sh, ...rest },
  ref,
) {
  return <a ref={ref} href={toHref(href)} {...rest} />;
});

export default Link;
