// What to do while an order waits for its payment (REQ-SHOP-09 to 12).
import { useState } from "react";
import { renderSVG } from "uqr";
import type { StoreOrder } from "@/types/store";
import { ErrorNotice } from "../Notice";
import Icon from "../Icon";
import { storeRequest } from "./client";
import PaymentFields, { usePayment } from "./PaymentFields";
import { METHOD_NAMES, dateTime } from "./ui";
import { t } from "../../../i18n";

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="break-all rounded-[14px] bg-[var(--color-bg-surface-hover)] p-3 font-mono text-base">{code}</p>
      <button
        type="button"
        className="btn-secondary mt-3"
        onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true), () => setCopied(false))}
      >
        <Icon name={copied ? "check" : "paper"} size={18} /> {copied ? t("Copied") : t("Copy code")}
      </button>
    </div>
  );
}

export default function PaymentPanel({ order, onOrder }: { order: StoreOrder; onOrder: (o: StoreOrder) => void }) {
  const waiting = order.payment?.status === "PENDING" ? order.payment : null;
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const payment = usePayment();

  async function run(url: string, body: unknown) {
    setBusy(true);
    const res = await storeRequest<{ order: StoreOrder }>("POST", url, body);
    setProblem(res.error);
    setBusy(false);
    if (res.data) {
      setChoosing(false);
      onOrder(res.data.order);
    }
  }

  function pay() {
    const draft = payment.draft();
    if (draft.problem !== null) return setProblem(draft.problem);
    void run(`/api/orders/${order.id}/payments`, draft.body);
  }

  return (
    <section className="panel mb-10 p-5 md:p-7" aria-labelledby="pay-title">
      <h2 id="pay-title" className="text-3xl">
        {waiting && !choosing ? t("Pay with {method}", { method: t(METHOD_NAMES[waiting.method]) }) : t("Choose how to pay")}
      </h2>
      <p className="mb-5 mt-1 text-[var(--color-text-secondary)]">
        {t("The products are held for you until")} {dateTime(order.expiresAt)}.
      </p>
      {order.payment?.status === "DECLINED" && (
        <div className="mb-5">
          <ErrorNotice title={t("Payment declined")}>{t(order.payment.message)} {t("Choose another way to pay.")}</ErrorNotice>
        </div>
      )}
      {problem && (
        <div className="mb-5">
          <ErrorNotice>{problem}</ErrorNotice>
        </div>
      )}

      {waiting && !choosing ? (
        <>
          <div className="mb-6 flex flex-wrap items-start gap-6">
            {waiting.method === "PIX" && waiting.code && (
              <div
                role="img"
                aria-label={t("QR code of the simulated Pix")}
                className="w-48 rounded-[20px] border-2 border-[var(--color-border)] bg-white p-2"
                // The SVG is drawn here from a code made by the server; no typed text gets in.
                dangerouslySetInnerHTML={{ __html: renderSVG(waiting.code) }}
              />
            )}
            <div className="min-w-0 flex-1 basis-64">
              {waiting.code ? (
                <>
                  <p className="mb-3">
                    {waiting.method === "PIX"
                      ? t("The code only says that this is a simulation. A bank app will not accept it.")
                      : t("The bank 000 does not exist, so this slip cannot be paid.")}
                  </p>
                  <CopyCode code={waiting.code} />
                </>
              ) : (
                <p>
                  {t("Made-up payer:")} <strong className="break-all">{waiting.payerAccount}</strong>{t(". PayPal is not contacted.")}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" disabled={busy} onClick={() => run(`/api/orders/${order.id}/simulate`, { event: "PAYMENT_CONFIRMED" })}>
              {t("Simulate the payment")}
            </button>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setChoosing(true)}>
              {t("Pay another way")}
            </button>
          </div>
        </>
      ) : (
        <>
          <PaymentFields payment={payment} total={order.total} />
          <button type="button" className="btn-primary mt-6" disabled={busy} onClick={pay}>
            {busy ? t("One moment") : t("Continue")}
          </button>
        </>
      )}
    </section>
  );
}
