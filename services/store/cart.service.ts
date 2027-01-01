// Cart of the signed-in user (REQ-SHOP-01 to 03).
import { prisma } from "@/lib/db";
import { BusinessConflict, ResourceNotFound } from "@/lib/errors/domain";
import { fromCents, shippingCents, shippingDays, toCents } from "@/lib/store/rules";
import type { Cart, ShippingMethod } from "@/types/store";
import { productSelect, toStoreProduct } from "./products";

const METHODS: ShippingMethod[] = ["STANDARD", "EXPRESS"];

export async function getCart(userId: number): Promise<Cart> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: [{ createdAt: "asc" }, { productId: "asc" }],
    select: { quantity: true, product: { select: productSelect } },
  });
  const items = rows.map(({ product, quantity }) => {
    const p = toStoreProduct(product);
    return {
      product: p,
      quantity,
      total: fromCents(toCents(product.price) * quantity),
      available: p.forSale && p.stock >= quantity,
    };
  });
  const subtotal = rows.reduce((sum, r) => sum + toCents(r.product.price) * r.quantity, 0);
  return {
    items,
    count: rows.reduce((sum, r) => sum + r.quantity, 0),
    subtotal: fromCents(subtotal),
    shipping: METHODS.map((method) => {
      const cents = shippingCents(method, subtotal);
      return { method, price: fromCents(cents), days: shippingDays(method), total: fromCents(subtotal + cents) };
    }),
  };
}

/** Sets the quantity of a product; 0 removes it. */
export async function setCartItem(userId: number, productId: number, quantity: number): Promise<Cart> {
  if (quantity === 0) {
    await prisma.cartItem.deleteMany({ where: { userId, productId } });
    return getCart(userId);
  }
  const product = await prisma.product.findUnique({ where: { id: productId }, select: productSelect });
  if (!product) throw new ResourceNotFound("Product");
  if (!product.brand.isStore) throw new BusinessConflict("Only EcoShop's own products can be bought here");
  if (product.stock < quantity) {
    throw new BusinessConflict(product.stock === 0 ? `${product.name} is sold out` : `Only ${product.stock} left of ${product.name}`);
  }
  await prisma.cartItem.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId, quantity },
    update: { quantity },
  });
  return getCart(userId);
}
