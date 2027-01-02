// Orders of the simulated store (REQ-SHOP-06 to 17, ADR-0025).
// Every change of state goes through `lockOrder`: the conditional update holds the row, so
// paying, canceling and expiring the same order cannot both succeed.
import { Prisma, type OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { BusinessConflict, ResourceNotFound } from "@/lib/errors/domain";
import {
  PAYMENT_WINDOW_MS,
  SIMULATION_NOTICE,
  fromCents,
  orderNumber,
  payerAccount,
  paymentCode,
  shippingCents,
  toCents,
} from "@/lib/store/rules";
import type { TestCard } from "@/lib/store/test-cards";
import type { CheckoutInput, PaymentInput, SimulatedEvent } from "@/lib/schemas/store";
import type { Receipt, StoreOrder } from "@/types/store";
import { notifyOrder } from "@/services/notification.service";
import { addressCity, addressLine } from "./address.service";
import { stockChanged } from "./products";

const include = {
  user: { select: { name: true } },
  items: { orderBy: { id: "asc" } },
  payments: { orderBy: { id: "desc" }, take: 1 },
} satisfies Prisma.OrderInclude;
type Row = Prisma.OrderGetPayload<{ include: typeof include }>;

const iso = (d: Date | null) => d?.toISOString() ?? null;

function toDto(o: Row): StoreOrder {
  const p = o.payments[0];
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    customer: o.user.name,
    items: o.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      description: i.description,
      unitPrice: Number(i.unitPrice),
      quantity: i.quantity,
      total: fromCents(toCents(i.unitPrice) * i.quantity),
    })),
    subtotal: Number(o.subtotal),
    shipping: Number(o.shipping),
    total: Number(o.total),
    shippingMethod: o.shippingMethod,
    address: { recipient: o.recipient, line: o.addressLine, city: o.addressCity, zip: o.addressZip },
    payment: p
      ? {
          method: p.method,
          status: p.status,
          amount: Number(p.amount),
          installments: p.installments,
          cardBrand: p.cardBrand,
          cardLast4: p.cardLast4,
          payerAccount: p.payerAccount,
          code: p.code,
          message: p.message,
          confirmedAt: iso(p.confirmedAt),
        }
      : null,
    createdAt: o.createdAt.toISOString(),
    expiresAt: o.expiresAt.toISOString(),
    paidAt: iso(o.paidAt),
    shippedAt: iso(o.shippedAt),
    deliveredAt: iso(o.deliveredAt),
    closedAt: iso(o.closedAt),
  };
}

/** Who is asking. An ADMIN reaches every order; anyone else only their own (REQ-SHOP-17). */
export interface Viewer {
  id: number;
  type: string;
}
const reach = (viewer: Viewer) => (viewer.type === "ADMIN" ? {} : { userId: viewer.id });

type Tx = Prisma.TransactionClient;

/** Moves the order only if it still is in one of `from`; otherwise it is a conflict. */
async function lockOrder(tx: Tx, id: number, from: OrderStatus[], data: Prisma.OrderUpdateManyMutationInput, refusal: string) {
  const { count } = await tx.order.updateMany({ where: { id, status: { in: from } }, data });
  if (count === 0) throw new BusinessConflict(refusal);
}

/** Gives the stock back. Called once per order, after `lockOrder` closed it. */
async function returnStock(tx: Tx, orderId: number): Promise<void> {
  const items = await tx.orderItem.findMany({ where: { orderId }, orderBy: { productId: "asc" } });
  for (const { productId, quantity } of items) {
    if (productId !== null) await tx.product.updateMany({ where: { id: productId }, data: { stock: { increment: quantity } } });
  }
}

/** Called when an account is deleted, in the same transaction. */
export async function returnStockOfUser(tx: Tx, userId: number): Promise<boolean> {
  const open = await tx.order.findMany({ where: { userId, status: { in: ["PENDING_PAYMENT", "PAID"] } }, select: { id: true } });
  for (const { id } of open) await returnStock(tx, id);
  return open.length > 0;
}

/** REQ-SHOP-16: no background job; runs before orders are read, created or paid. */
export async function expireOrders(now = new Date()): Promise<void> {
  const late = await prisma.order.findMany({
    where: { status: "PENDING_PAYMENT", expiresAt: { lte: now } },
    select: { id: true },
  });
  for (const { id } of late) {
    const expired = await prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id, status: "PENDING_PAYMENT" },
        data: { status: "EXPIRED", closedAt: now },
      });
      if (count === 0) return false;
      await tx.payment.updateMany({ where: { orderId: id, status: "PENDING" }, data: { status: "CANCELED" } });
      await returnStock(tx, id);
      return true;
    });
    if (expired) await stockChanged();
  }
}

async function findOrder(viewer: Viewer, id: number): Promise<Row> {
  const order = await prisma.order.findFirst({ where: { id, ...reach(viewer) }, include });
  if (!order) throw new ResourceNotFound("Order");
  return order;
}

export async function getOrder(viewer: Viewer, id: number): Promise<StoreOrder> {
  await expireOrders();
  return toDto(await findOrder(viewer, id));
}

/** `all` is honored only for an ADMIN. The newest 100. */
export async function listOrders(viewer: Viewer, all: boolean): Promise<StoreOrder[]> {
  await expireOrders();
  const rows = await prisma.order.findMany({
    where: all ? reach(viewer) : { userId: viewer.id },
    orderBy: { id: "desc" },
    take: 100,
    include,
  });
  return rows.map(toDto);
}

/** REQ-SHOP-06 to 08. `created` is false when the same checkout was already sent. */
export async function checkout(userId: number, input: CheckoutInput): Promise<{ order: StoreOrder; created: boolean }> {
  await expireOrders();
  const viewer = { id: userId, type: "CUSTOMER" };
  const key = { userId_checkoutKey: { userId, checkoutKey: input.checkoutKey } };
  const earlier = () => prisma.order.findUnique({ where: key, select: { id: true } });

  const repeated = await earlier();
  if (repeated) return { order: toDto(await findOrder(viewer, repeated.id)), created: false };

  try {
    const id = await prisma.$transaction((tx) => createFromCart(tx, userId, input));
    await stockChanged();
    return { order: toDto(await findOrder(viewer, id)), created: true };
  } catch (err) {
    // The same checkout arrived twice at once: the other request made the order.
    const winner = await earlier();
    if (winner) return { order: toDto(await findOrder(viewer, winner.id)), created: false };
    throw err;
  }
}

async function createFromCart(tx: Tx, userId: number, input: CheckoutInput) {
  const address = await tx.address.findFirst({ where: { id: input.addressId, userId } });
  if (!address) throw new ResourceNotFound("Address");

  // Always in the same order, so two checkouts never wait for each other in a circle.
  const items = await tx.cartItem.findMany({ where: { userId }, orderBy: { productId: "asc" } });
  if (items.length === 0) throw new BusinessConflict("Your cart is empty");
  const { count } = await tx.cartItem.deleteMany({ where: { userId } });
  if (count !== items.length) throw new BusinessConflict("Your cart changed. Check it and try again");

  for (const { productId, quantity } of items) {
    const taken = await tx.product.updateMany({
      where: { id: productId, stock: { gte: quantity }, brand: { isStore: true } },
      data: { stock: { decrement: quantity } },
    });
    if (taken.count === 0) throw new BusinessConflict("A product in your cart is no longer available in this quantity");
  }

  // Read after the stock update: the rows are locked, so these are the prices of the order.
  const products = await tx.product.findMany({ where: { id: { in: items.map((i) => i.productId) } } });
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = items.map(({ productId, quantity }) => ({ product: byId.get(productId)!, quantity }));
  const subtotal = lines.reduce((sum, l) => sum + toCents(l.product.price) * l.quantity, 0);
  const shipping = shippingCents(input.shippingMethod, subtotal);
  if (toCents(input.expectedTotal) !== subtotal + shipping) {
    throw new BusinessConflict("The total changed. Check your cart and try again");
  }

  const order = await tx.order.create({
    data: {
      number: orderNumber(),
      userId,
      checkoutKey: input.checkoutKey,
      subtotal: fromCents(subtotal),
      shipping: fromCents(shipping),
      total: fromCents(subtotal + shipping),
      shippingMethod: input.shippingMethod,
      recipient: address.recipient,
      addressLine: addressLine(address),
      addressCity: addressCity(address),
      addressZip: address.zip,
      expiresAt: new Date(Date.now() + PAYMENT_WINDOW_MS),
      items: {
        create: lines.map(({ product, quantity }) => ({
          productId: product.id,
          name: product.name,
          description: product.description,
          unitPrice: product.price,
          quantity,
        })),
      },
    },
  });
  return order.id;
}

/**
 * REQ-SHOP-09 to 12. `card` is the test card the handler recognized: the typed number never
 * gets here. A declined card does not throw: it is recorded, and the order keeps waiting.
 */
export async function pay(userId: number, orderId: number, input: PaymentInput, card?: TestCard): Promise<StoreOrder> {
  await expireOrders();
  const viewer = { id: userId, type: "CUSTOMER" };
  const order = await findOrder(viewer, orderId);
  const approved = card !== undefined && card.declined === null;
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await lockOrder(
      tx,
      orderId,
      ["PENDING_PAYMENT"],
      approved ? { status: "PAID", paidAt: now } : { status: "PENDING_PAYMENT" },
      "This order is no longer waiting for a payment",
    );
    // A new attempt replaces the code of the previous one.
    await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELED" } });
    await tx.payment.create({
      data: {
        orderId,
        method: input.method,
        amount: order.total,
        status: card ? (approved ? "APPROVED" : "DECLINED") : "PENDING",
        installments: input.method === "CARD" ? input.installments : 1,
        cardBrand: card?.brand,
        cardLast4: card?.number.slice(-4),
        message: card?.declined,
        payerAccount: input.method === "PAYPAL" ? payerAccount() : null,
        code: paymentCode(input.method, order.number, toCents(order.total)),
        confirmedAt: approved ? now : null,
      },
    });
    if (approved) await notifyOrder(tx, orderId, "ORDER_PAID");
  });
  return toDto(await findOrder(viewer, orderId));
}

/** What the outside world would tell a real store: money arrived, parcel left, parcel arrived. */
export async function simulate(viewer: Viewer, orderId: number, event: SimulatedEvent): Promise<StoreOrder> {
  await expireOrders();
  await findOrder(viewer, orderId);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    if (event === "SHIPPED") {
      await lockOrder(tx, orderId, ["PAID"], { status: "SHIPPED", shippedAt: now }, "Only a paid order can be shipped");
      return notifyOrder(tx, orderId, "ORDER_SHIPPED");
    }
    if (event === "DELIVERED") {
      await lockOrder(tx, orderId, ["SHIPPED"], { status: "DELIVERED", deliveredAt: now }, "Only a shipped order can be delivered");
      return notifyOrder(tx, orderId, "ORDER_DELIVERED");
    }
    await lockOrder(tx, orderId, ["PENDING_PAYMENT"], { status: "PAID", paidAt: now }, "This order is not waiting for a payment");
    const { count } = await tx.payment.updateMany({
      where: { orderId, status: "PENDING" },
      data: { status: "APPROVED", confirmedAt: now },
    });
    if (count === 0) throw new BusinessConflict("Choose a payment method first");
    await notifyOrder(tx, orderId, "ORDER_PAID");
  });
  return toDto(await findOrder(viewer, orderId));
}

/** REQ-SHOP-15. */
export async function cancel(viewer: Viewer, orderId: number): Promise<StoreOrder> {
  await findOrder(viewer, orderId);
  await prisma.$transaction(async (tx) => {
    await lockOrder(
      tx,
      orderId,
      ["PENDING_PAYMENT", "PAID"],
      { status: "CANCELED", closedAt: new Date() },
      "This order can no longer be canceled",
    );
    await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELED" } });
    await tx.payment.updateMany({ where: { orderId, status: "APPROVED" }, data: { status: "REFUNDED" } });
    await returnStock(tx, orderId);
    await notifyOrder(tx, orderId, "ORDER_CANCELED");
  });
  await stockChanged();
  return toDto(await findOrder(viewer, orderId));
}

/** REQ-SHOP-13: only for an order that was paid and not canceled. */
export async function getReceipt(viewer: Viewer, orderId: number): Promise<Receipt> {
  const order = toDto(await findOrder(viewer, orderId));
  if (order.payment?.status !== "APPROVED" || !order.paidAt) {
    throw new BusinessConflict("The receipt is available after the payment");
  }
  return { simulated: true, notice: SIMULATION_NOTICE, number: `SIM-${order.number}`, issuedAt: order.paidAt, order };
}
