// Rules of the simulated store that need no database (spec 019).
// Money is added up in cents, so no total depends on floating point.
import { randomBytes, randomInt } from "node:crypto";
import type { PaymentMethod, ShippingMethod } from "@prisma/client";

export const MAX_QUANTITY = 10;
export const MAX_ADDRESSES = 5;
export const PAYMENT_WINDOW_MS = 30 * 60 * 1000;

export const SIMULATION_NOTICE =
  "Simulated purchase. Nothing was charged and nothing will be delivered. This receipt has no fiscal value.";

const SHIPPING: Record<ShippingMethod, { cents: number; days: number }> = {
  STANDARD: { cents: 1490, days: 6 },
  EXPRESS: { cents: 2990, days: 2 },
};
const FREE_STANDARD_FROM = 15_000;

export const toCents = (value: { toString(): string } | number): number => Math.round(Number(value) * 100);
export const fromCents = (cents: number): number => cents / 100;

export function shippingCents(method: ShippingMethod, subtotal: number): number {
  return method === "STANDARD" && subtotal >= FREE_STANDARD_FROM ? 0 : SHIPPING[method].cents;
}

export const shippingDays = (method: ShippingMethod): number => SHIPPING[method].days;

// No 0/O or 1/I: the number is read by people.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const code = (size: number) => Array.from(randomBytes(size), (b) => ALPHABET[b % ALPHABET.length]).join("");

export const orderNumber = (): string => `ES-${code(8)}`;

/** Codes nobody can pay: each one says what it is, or belongs to a bank that does not exist (000). */
export function paymentCode(method: PaymentMethod, order: string, cents: number): string | null {
  if (method === "PIX") return `SIMULATION-NOT-A-PAYMENT/PIX/${order}/BRL${(cents / 100).toFixed(2)}`;
  if (method === "BOLETO") {
    const digits = (n: number) => Array.from({ length: n }, () => randomInt(10)).join("");
    return `00000.00000 00000.${digits(6)} 00000.${digits(6)} 0 ${"0".repeat(4)}${String(cents).padStart(10, "0")}`;
  }
  return null;
}

/** `.example` is reserved: it can never be a real address. */
export const payerAccount = (): string => `buyer-${code(5).toLowerCase()}@paypal-simulation.example`;
