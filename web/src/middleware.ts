// Astro middleware (spec 017; ADR-0024): proxy API/photo paths, then guard pages.
import { defineMiddleware } from "astro:middleware";
import { guardPage } from "./lib/guard";
import { isProxied, proxy } from "./lib/proxy";

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;

  // Prerendered pages run this at build time with no request to proxy or guard.
  if (context.isPrerendered) return next();

  if (isProxied(pathname)) {
    let client: string | undefined;
    try {
      client = context.clientAddress;
    } catch {
      client = undefined;
    }
    return proxy(context.request, client);
  }

  const target = await guardPage({
    pathname,
    search,
    cookie: (name) => context.cookies.get(name)?.value,
  });
  if (target) return context.redirect(target, 302);

  return next();
});
