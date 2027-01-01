// Favorites of the signed-in user (REQ-SHOP-04): any product of the catalog.
import { prisma } from "@/lib/db";
import { ResourceNotFound } from "@/lib/errors/domain";
import type { StoreProduct } from "@/types/store";
import { productSelect, toStoreProduct } from "./products";

export async function listFavorites(userId: number): Promise<StoreProduct[]> {
  const rows = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { product: { select: productSelect } },
  });
  return rows.map((r) => toStoreProduct(r.product));
}

export async function addFavorite(userId: number, productId: number): Promise<void> {
  const exists = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!exists) throw new ResourceNotFound("Product");
  await prisma.favorite.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId },
    update: {},
  });
}

export async function removeFavorite(userId: number, productId: number): Promise<void> {
  await prisma.favorite.deleteMany({ where: { userId, productId } });
}
