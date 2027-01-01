// Contract of the simulated store (spec 019), shared by the services and the interface.
import type { AddressLabel, OrderStatus, PaymentMethod, PaymentStatus, ShippingMethod } from "@prisma/client";

export type { AddressLabel, OrderStatus, PaymentMethod, PaymentStatus, ShippingMethod };

export interface StoreProduct {
  id: number;
  name: string;
  description: string | null;
  photoUrl: string | null;
  price: number;
  stock: number;
  brand: string;
  /** Belongs to the store brand, so it can be bought (REQ-SHOP-01). */
  forSale: boolean;
}

export interface CartLine {
  product: StoreProduct;
  quantity: number;
  total: number;
  /** The stock no longer covers the quantity, or the product left the store. */
  available: boolean;
}

export interface ShippingOption {
  method: ShippingMethod;
  price: number;
  days: number;
  total: number;
}

export interface Cart {
  items: CartLine[];
  count: number;
  subtotal: number;
  shipping: ShippingOption[];
}

export interface StoreAddress {
  id: number;
  label: AddressLabel;
  recipient: string;
  line: string;
  city: string;
  zip: string;
  isDefault: boolean;
}

export interface OrderPayment {
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  installments: number;
  cardBrand: string | null;
  cardLast4: string | null;
  payerAccount: string | null;
  code: string | null;
  message: string | null;
  confirmedAt: string | null;
}

export interface OrderLine {
  productId: number | null;
  name: string;
  description: string | null;
  unitPrice: number;
  quantity: number;
  total: number;
}

export interface StoreOrder {
  id: number;
  number: string;
  status: OrderStatus;
  customer: string;
  items: OrderLine[];
  subtotal: number;
  shipping: number;
  total: number;
  shippingMethod: ShippingMethod;
  address: { recipient: string; line: string; city: string; zip: string };
  /** The last attempt; `null` while nothing was tried. */
  payment: OrderPayment | null;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  closedAt: string | null;
}

export interface Receipt {
  simulated: true;
  notice: string;
  number: string;
  issuedAt: string;
  order: StoreOrder;
}
