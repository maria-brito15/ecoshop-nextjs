// Made-up addresses (REQ-SHOP-05). Route: "/addresses". There is no field to type one.
import { useState } from "react";
import type { AddressLabel, StoreAddress } from "@/types/store";
import { EmptyNotice, ErrorNotice } from "./parts/Notice";
import { storeRequest, useStoreData } from "./parts/store/client";
import { Loading, SimulationNotice, StorePage } from "./parts/store/ui";
import { t } from "../i18n";

const LABELS: Record<AddressLabel, string> = { HOME: "Home address", WORK: "Work", OTHER: "Other" };

export default function AddressesPage() {
  const { data, error, reload } = useStoreData<{ addresses: StoreAddress[] }>("/api/addresses");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(method: "POST" | "PUT" | "DELETE", url: string, body?: unknown) {
    setBusy(true);
    const res = await storeRequest(method, url, body);
    setProblem(res.error);
    await reload();
    setBusy(false);
  }

  const addresses = data?.addresses ?? [];
  return (
    <StorePage title={t("Addresses")} account>
      <SimulationNotice />
      {(problem ?? error) && (
        <div className="mb-6">
          <ErrorNotice>{problem ?? t(error?.message)}</ErrorNotice>
        </div>
      )}
      {!data && !error && <Loading what={t("your addresses")} />}
      {data && (
        <>
          {addresses.length === 0 ? (
            <EmptyNotice title={t("No address yet")}>
              <p>{t("The store makes one up: a person, a street and a city that do not exist.")}</p>
            </EmptyNotice>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {addresses.map((a) => (
                <li key={a.id} className="panel flex flex-col p-5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2 font-bold">
                      {t("Label")}
                      <select
                        className="field !w-auto font-normal"
                        value={a.label}
                        disabled={busy}
                        onChange={(e) => run("PUT", `/api/addresses/${a.id}`, { label: e.target.value })}
                      >
                        {Object.entries(LABELS).map(([value, name]) => (
                          <option key={value} value={value}>
                            {t(name)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {a.isDefault && <span className="chip">{t("Default")}</span>}
                  </div>
                  <p className="text-lg font-extrabold">{a.recipient}</p>
                  <p>{a.line}</p>
                  <p>
                    {a.city}, {a.zip}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-5 pt-3">
                    {!a.isDefault && (
                      <button type="button" disabled={busy} className="inline-link min-h-[44px]" onClick={() => run("PUT", `/api/addresses/${a.id}`, { isDefault: true })}>
                        {t("Make default")}
                      </button>
                    )}
                    <button type="button" disabled={busy} className="inline-link min-h-[44px]" onClick={() => run("DELETE", `/api/addresses/${a.id}`)}>
                      {t("Remove")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn-primary mt-6" disabled={busy || addresses.length >= 5} onClick={() => run("POST", "/api/addresses", {})}>
            {t("Generate an address")}
          </button>
          {addresses.length >= 5 && <p className="mt-2">{t("Five is the limit. Remove one to generate another.")}</p>}
        </>
      )}
    </StorePage>
  );
}
