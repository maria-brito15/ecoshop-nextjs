// Payment methods of the simulated store (REQ-SHOP-09 to 12). The card number is checked here
// against the test list, so any other number never leaves the browser (ADR-0025).
import { useState } from "react";
import { ONLY_TEST_CARDS, TEST_CARDS, findTestCard } from "@/lib/store/test-cards";
import type { PaymentMethod } from "@/types/store";
import { formatPrice } from "../../../lib/material";
import { t } from "../../../i18n";

const METHODS: { value: PaymentMethod; name: string; hint: string }[] = [
  { value: "PIX", name: "Pix", hint: "A QR code to confirm on the next page" },
  { value: "CARD", name: "Card", hint: "Test cards only, up to 6 installments" },
  { value: "PAYPAL", name: "PayPal", hint: "A made-up payer account, no sign-in" },
  { value: "BOLETO", name: "Boleto", hint: "A bank slip number nobody can pay" },
];

const grouped = (digits: string) => digits.replace(/\D/g, "").slice(0, 16).replace(/(.{4})(?=.)/g, "$1 ");

/** The body for `POST /api/orders/[id]/payments`, or the reason why it cannot be sent. */
export type PaymentDraft = { body: Record<string, unknown>; problem: null } | { body: null; problem: string };

export function usePayment() {
  const [method, setMethod] = useState<PaymentMethod>("PIX");
  const [cardNumber, setCardNumber] = useState(grouped(TEST_CARDS[0].number));
  const [installments, setInstallments] = useState(1);

  function draft(): PaymentDraft {
    if (method !== "CARD") return { body: { method }, problem: null };
    const card = findTestCard(cardNumber);
    if (!card) return { body: null, problem: ONLY_TEST_CARDS };
    return { body: { method, cardNumber: card.number, installments }, problem: null };
  }
  return { method, setMethod, cardNumber, setCardNumber, installments, setInstallments, draft };
}

export default function PaymentFields({ payment, total }: { payment: ReturnType<typeof usePayment>; total: number }) {
  const { method, setMethod, cardNumber, setCardNumber, installments, setInstallments } = payment;
  const card = findTestCard(cardNumber);

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("Payment method")}>
        {METHODS.map((m) => (
          <label
            key={m.value}
            className={`panel flex cursor-pointer items-start gap-3 p-4 ${method === m.value ? "!border-[var(--color-primary)]" : ""}`}
          >
            <input type="radio" name="method" value={m.value} checked={method === m.value} onChange={() => setMethod(m.value)} className="mt-1 h-5 w-5 accent-[#15803d]" />
            <span>
              <strong className="block text-lg leading-tight">{t(m.name)}</strong>
              <span className="text-[var(--color-text-secondary)]">{t(m.hint)}</span>
            </span>
          </label>
        ))}
      </div>

      {method === "CARD" && (
        <div className="mt-5 grid gap-5">
          <div>
            <p className="mb-2 font-bold" id="test-cards">
              {t("Pick a test card")}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="test-cards">
              {TEST_CARDS.map((c) => (
                <button
                  key={c.number}
                  type="button"
                  aria-pressed={card?.number === c.number}
                  onClick={() => setCardNumber(grouped(c.number))}
                  className={`min-h-[44px] rounded-[14px] border-2 px-3 font-semibold ${
                    card?.number === c.number ? "border-[#0f3d26] bg-[#0f3d26] text-white dark:border-[#c8ee8f]" : "border-[var(--color-border-hover)]"
                  }`}
                >
                  {t(c.label)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="test-card-number" className="mb-1.5 block font-bold">
                {t("Test card number")}
              </label>
              <input
                id="test-card-number"
                className="field"
                inputMode="numeric"
                autoComplete="off"
                value={cardNumber}
                onChange={(e) => setCardNumber(grouped(e.target.value))}
                aria-invalid={!card}
                aria-describedby="test-card-help"
              />
            </div>
            <label className="font-bold">
              {t("Installments")}
              <select className="field mt-1.5 font-normal" value={installments} onChange={(e) => setInstallments(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? t("1 payment of {total}", { total: formatPrice(total) }) : t("{n} payments of about {each}", { n, each: formatPrice(total / n) })}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p id="test-card-help" className={card ? "text-[var(--color-text-secondary)]" : "font-bold text-[var(--color-error)]"}>
            {card ? t("No name, date or security code: a test card does not need them.") : t(ONLY_TEST_CARDS)}
          </p>
        </div>
      )}
    </div>
  );
}
