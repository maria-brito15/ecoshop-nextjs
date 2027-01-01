// The only card numbers the store accepts (REQ-SHOP-10, ADR-0025). They are the public
// test numbers of the payment industry and belong to nobody. Used by the server and by
// the checkout page, which refuses any other number before sending it.

export interface TestCard {
  number: string;
  brand: "Visa" | "Mastercard";
  /** `null` = approved. */
  declined: string | null;
  label: string;
}

export const TEST_CARDS: readonly TestCard[] = [
  { number: "4242424242424242", brand: "Visa", declined: null, label: "Visa, approved" },
  { number: "5555555555554444", brand: "Mastercard", declined: null, label: "Mastercard, approved" },
  { number: "4000000000000002", brand: "Visa", declined: "The test bank declined this card.", label: "Visa, declined" },
  { number: "4000000000009995", brand: "Visa", declined: "This test card has no funds.", label: "Visa, no funds" },
];

export const ONLY_TEST_CARDS = "Only the test cards are accepted. Never type a real card number here.";

export function findTestCard(typed: string): TestCard | undefined {
  const digits = typed.replace(/[\s-]/g, "");
  return TEST_CARDS.find((c) => c.number === digits);
}
