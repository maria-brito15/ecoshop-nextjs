// Input of the simulated store (spec 019). Unknown fields are dropped by Zod, so a typed
// address or a card holder never reaches a service.
import { z } from "zod";
import { MAX_QUANTITY } from "@/lib/store/rules";

const id = z.number().int().positive().max(2_147_483_647);

export const cartItemSchema = z.object({
  productId: id,
  quantity: z.number().int().min(0).max(MAX_QUANTITY, `The limit is ${MAX_QUANTITY} of each product`),
});

const label = z.enum(["HOME", "WORK", "OTHER"]);
export const newAddressSchema = z.object({ label: label.default("HOME") });
export const updateAddressSchema = z
  .object({ label: label.optional(), isDefault: z.literal(true).optional() })
  .refine((v) => v.label !== undefined || v.isDefault !== undefined, "Nothing to change");

export const checkoutSchema = z.object({
  addressId: id,
  shippingMethod: z.enum(["STANDARD", "EXPRESS"]),
  /** One per checkout page: sending it again returns the same order (REQ-SHOP-07). */
  checkoutKey: z.string().uuid(),
  /** What the person saw; the server calculates its own and refuses a difference (REQ-SHOP-03). */
  expectedTotal: z.number().nonnegative(),
});

export const paymentSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("PIX") }),
  z.object({ method: z.literal("BOLETO") }),
  z.object({ method: z.literal("PAYPAL") }),
  z.object({
    method: z.literal("CARD"),
    cardNumber: z.string().max(40),
    installments: z.number().int().min(1).max(6).default(1),
  }),
]);

export const simulateSchema = z.object({ event: z.enum(["PAYMENT_CONFIRMED", "SHIPPED", "DELIVERED"]) });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type SimulatedEvent = z.infer<typeof simulateSchema>["event"];
