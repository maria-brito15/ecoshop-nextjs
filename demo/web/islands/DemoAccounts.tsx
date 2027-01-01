// One-tap sign-in with the sample accounts. It uses the same route as the sign-in form.
import { useEffect, useState } from "react";
import { storeRequest } from "./parts/store/client";
import { go } from "@/demo/navigation";

const PASSWORD = "ecoshop-demo";
export const ACCOUNTS = {
  customer: { email: "john@customer.com", label: "Enter as John, a customer" },
  admin: { email: "admin@ecoplace.com", label: "Enter as the administrator" },
} as const;

export async function enter(account: keyof typeof ACCOUNTS, href: string): Promise<string | null> {
  const res = await storeRequest("POST", "/api/auth", { email: ACCOUNTS[account].email, password: PASSWORD });
  if (res.error === null) go(href);
  return res.error;
}

/** The page arrives before its code: until then a click would be lost. */
export function useReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

export default function DemoAccounts({ next }: { next?: string }) {
  const ready = useReady();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function open(account: keyof typeof ACCOUNTS) {
    setBusy(true);
    const wanted = next ?? new URLSearchParams(location.search).get("next") ?? "";
    const fallback = account === "admin" ? "/dashboard" : "/orders";
    const error = await enter(account, /^\/(?!\/)/.test(wanted) ? wanted : fallback);
    setProblem(error);
    if (error) setBusy(false);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary" disabled={!ready || busy} onClick={() => open("customer")}>
          {ACCOUNTS.customer.label}
        </button>
        <button type="button" className="btn-secondary" disabled={!ready || busy} onClick={() => open("admin")}>
          {ACCOUNTS.admin.label}
        </button>
      </div>
      <p className="mt-3" role="status">
        {problem ?? (busy ? "Signing in" : "")}
      </p>
    </div>
  );
}
