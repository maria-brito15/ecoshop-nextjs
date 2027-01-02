// Requests of the simulated store (spec 019). A 401 renews the session once (ADR-0021);
// without a session the person signs in and comes back to the same page.
import { useCallback, useEffect, useState } from "react";

export type Result<T> = { data: T; error: null; status: number } | { data: null; error: string; status: number };

export const CART_CHANGED = "ecoshop:cart";
export const NOTICES_CHANGED = "ecoshop:notices";

async function send(method: string, url: string, body?: unknown): Promise<Response> {
  return fetch(url, {
    method,
    credentials: "include",
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
}

function signIn(): void {
  window.location.assign(`/sign-in?next=${encodeURIComponent(window.location.pathname)}`);
}

export async function storeRequest<T>(method: "GET" | "POST" | "PUT" | "DELETE", url: string, body?: unknown): Promise<Result<T>> {
  try {
    let res = await send(method, url, body);
    if (res.status === 401 && (await send("POST", "/api/auth/refresh")).ok) res = await send(method, url, body);
    if (res.status === 401) {
      signIn();
      return { data: null, error: "Sign in to continue", status: 401 };
    }
    const json = (await res.json()) as T & { error?: string };
    if (!res.ok) return { data: null, error: json.error ?? "Something went wrong", status: res.status };
    if (method !== "GET" && (url === "/api/cart" || url.startsWith("/api/orders"))) window.dispatchEvent(new Event(CART_CHANGED));
    if (method !== "GET" && (url === "/api/notifications" || url.startsWith("/api/orders"))) window.dispatchEvent(new Event(NOTICES_CHANGED));
    return { data: json, error: null, status: res.status };
  } catch {
    return { data: null, error: "Connection failure. Try again.", status: 0 };
  }
}

/** Loads a store resource; `reload` keeps the current data on screen while it runs. */
export function useStoreData<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<{ message: string; status: number } | null>(null);
  const reload = useCallback(async () => {
    const res = await storeRequest<T>("GET", url);
    if (res.data) setData(res.data);
    setError(res.error === null ? null : { message: res.error, status: res.status });
  }, [url]);
  useEffect(() => void reload(), [reload]);
  return { data, setData, error, reload };
}
