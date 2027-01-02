// Notices inside the site (REQ-PERF-09 to 12). Each one is written in the same transaction as
// the change it tells about, and only for people who want that kind.
import type { NotificationKind, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ResourceNotFound } from "@/lib/errors/domain";
import type { UpdateNotificationsInput } from "@/lib/schemas/notification";
import type { NotificationsResponse } from "@/types/notification";

type Tx = Prisma.TransactionClient;
type OrderNotice = Extract<NotificationKind, `ORDER_${string}`>;

const PAGE = 30;

export async function listNotifications(userId: number): Promise<NotificationsResponse> {
  const [user, rows, unread] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { notifyOrders: true, notifyFavorites: true } }),
    prisma.notification.findMany({ where: { userId }, orderBy: { id: "desc" }, take: PAGE }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  if (!user) throw new ResourceNotFound("User");
  return {
    notifications: rows.map(({ id, kind, subject, link, createdAt, readAt }) => ({
      id,
      kind,
      subject,
      link,
      createdAt: createdAt.toISOString(),
      read: readAt !== null,
    })),
    unread,
    settings: { orders: user.notifyOrders, favorites: user.notifyFavorites },
  };
}

export async function updateNotifications(userId: number, input: UpdateNotificationsInput): Promise<NotificationsResponse> {
  if (input.orders !== undefined || input.favorites !== undefined) {
    await prisma.user.update({
      where: { id: userId },
      data: { notifyOrders: input.orders, notifyFavorites: input.favorites },
    });
  }
  if (input.read) {
    await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  }
  return listNotifications(userId);
}

export async function notifyOrder(tx: Tx, orderId: number, kind: OrderNotice): Promise<void> {
  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { number: true, userId: true, user: { select: { notifyOrders: true } } },
  });
  if (!order.user.notifyOrders) return;
  await tx.notification.create({ data: { userId: order.userId, kind, subject: order.number, link: `/orders/${orderId}` } });
}

interface Offer {
  id: number;
  name: string;
  price: { toString(): string };
  stock: number;
  brand: { isStore: boolean };
}

/** Tells who favorited the product that it is for sale again, or that it costs less. */
export async function notifyFavorites(tx: Tx, before: Offer, after: Offer): Promise<void> {
  const kinds: NotificationKind[] = [];
  if (after.brand.isStore && before.stock === 0 && after.stock > 0) kinds.push("BACK_IN_STOCK");
  if (Number(after.price) < Number(before.price)) kinds.push("PRICE_DROP");
  if (kinds.length === 0) return;

  const people = await tx.favorite.findMany({
    where: { productId: after.id, user: { notifyFavorites: true } },
    select: { userId: true },
  });
  await tx.notification.createMany({
    data: people.flatMap(({ userId }) => kinds.map((kind) => ({ userId, kind, subject: after.name, link: `/products/${after.id}` }))),
  });
}
