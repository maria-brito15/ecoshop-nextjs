// Astro middleware (spec 017; ADR-0024): proxy API/photo paths, then guard pages.
import { defineMiddleware } from "astro:middleware";
import { guardPage } from "./lib/guard";
import { isProxied, proxy } from "./lib/proxy";
import { AsyncLocalStorage } from "node:async_hooks";
import { LANG_COOKIE, pickLanguage, setLanguageSource, type Lang } from "./i18n";

/** Language of each request: two people asking at the same time do not mix (ADR-0027). */
const requestLanguage = new AsyncLocalStorage<Lang>();
setLanguageSource(() => requestLanguage.getStore() ?? "en");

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

  const lang = pickLanguage(context.cookies.get(LANG_COOKIE)?.value, context.request.headers.get("accept-language"));
  return requestLanguage.run(lang, async () => {
    const res = await next();
    if (!res.headers.get("content-type")?.startsWith("text/html")) return res;
    // The page renders while it is read, so it is read here, where the language is known.
    const page = new Response(await res.text(), res);
    page.headers.append("Vary", "Accept-Language, Cookie");
    return page;
  });
});
