// Simulated receipt (REQ-SHOP-13). Route: "/orders/[id]/receipt". Printable, and it always
// says what it is: on the top, across the middle and at the bottom.
import type { Receipt } from "@/types/store";
import { formatPrice } from "../lib/material";
import Icon from "./parts/Icon";
import { ErrorNotice } from "./parts/Notice";
import { useStoreData } from "./parts/store/client";
import { Loading, METHOD_NAMES, orderTotals, shortDate } from "./parts/store/ui";
import { t } from "../i18n";

const line = "border-t-2 border-dashed border-[#0f3d26] my-4";

export default function ReceiptPage({ id }: { id: string }) {
  const { data, error } = useStoreData<{ receipt: Receipt }>(`/api/orders/${id}/receipt`);
  const receipt = data?.receipt;
  const order = receipt?.order;
  const payment = order?.payment;

  return (
    <main className="band min-h-screen py-10 print:bg-white print:py-0">
      <div className="container-eco max-w-[34rem]">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <a href={`/orders/${id}`} className="inline-flex min-h-[44px] items-center gap-1 font-semibold hover:underline">
            <Icon name="left" size={18} /> {t("Back to the order")}
          </a>
          {receipt && (
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              {t("Print or save")}
            </button>
          )}
        </div>

        {error && <ErrorNotice title={t("There is no receipt")}>{t(error.message)}</ErrorNotice>}
        {!receipt && !error && <Loading what={t("the receipt")} />}
        {receipt && order && payment && (
          <article className="rounded-[28px] bg-white p-6 text-[#0f3d26] sm:p-9">
            <span aria-hidden="true" className="mx-auto mb-5 block h-7 w-7 rounded-full border-[7px] border-[#c8ee8f]" />
            <h1 className="text-center text-4xl font-black tracking-[-0.035em]">EcoShop</h1>
            <p className="text-center">{t("Receipt")} {receipt.number}</p>
            <p className="mt-4 rounded-[14px] bg-[#0f3d26] px-4 py-3 text-center font-bold text-white print:border-2 print:border-[#0f3d26] print:bg-white print:text-[#0f3d26]">
              {receipt.notice}
            </p>
            <div className={line} />
            <ul>
              {order.items.map((i, index) => (
                <li key={index} className="flex justify-between gap-4 py-1.5">
                  <span>
                    <strong className="block">{t(i.name)}</strong>
                    {i.quantity} × {formatPrice(i.unitPrice)}
                  </span>
                  <span className="whitespace-nowrap font-bold">{formatPrice(i.total)}</span>
                </li>
              ))}
            </ul>
            <div className={line} />
            <dl>
              {orderTotals(order).map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 py-0.5">
                  <dt>{key}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-4 pt-2">
                <dt className="text-lg font-extrabold">{t("Total, not charged")}</dt>
                <dd className="text-3xl font-black">{formatPrice(order.total)}</dd>
              </div>
            </dl>
            <p className="my-5 rotate-[-2deg] rounded-[14px] border-4 border-[#15803d] py-2 text-center text-3xl font-black tracking-[-0.02em] text-[#15803d]">
              {t("Simulation")}
            </p>
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[9rem_1fr]">
              <dt className="font-bold">{t("Payment")}</dt>
              <dd className="break-words">
                {t(METHOD_NAMES[payment.method])}
                {payment.cardLast4 && t(", {cardBrand} test card ending in {cardLast4}", { cardBrand: payment.cardBrand ?? "", cardLast4: payment.cardLast4 })}
                {payment.installments > 1 && t(", {installments} installments", { installments: payment.installments })}
                {payment.payerAccount && `, ${payment.payerAccount}`}
              </dd>
              <dt className="font-bold">{t("Date")}</dt>
              <dd>{shortDate(receipt.issuedAt)}</dd>
              <dt className="font-bold">{t("Made-up address")}</dt>
              <dd>
                {order.address.recipient}, {order.address.line}, {order.address.city}, {order.address.zip}
              </dd>
            </dl>
          </article>
        )}
      </div>
    </main>
  );
}
