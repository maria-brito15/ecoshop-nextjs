// What the store services share about products: projection, DTO and cache invalidation.
import type { Prisma } from "@prisma/client";
import { invalidateCache, invalidateKey, productKey } from "@/lib/cache";
import type { StoreProduct } from "@/types/store";

export const productSelect = {
  id: true,
  name: true,
  description: true,
  photoUrl: true,
  price: true,
  stock: true,
  brand: { select: { name: true, isStore: true } },
} satisfies Prisma.ProductSelect;

type Row = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

export const toStoreProduct = (p: Row): StoreProduct => ({
  id: p.id,
  name: p.name,
  description: p.description,
  photoUrl: p.photoUrl,
  price: Number(p.price),
  stock: p.stock,
  brand: p.brand.name,
  forSale: p.brand.isStore,
});

/** The catalog shows the stock: a change must appear without waiting for the TTL (Art. IX). */
export async function stockChanged(productIds: (number | null)[]): Promise<void> {
  await Promise.all([
    ...productIds.filter((id) => id !== null).map((id) => invalidateKey(productKey(id))),
    invalidateCache("PRODUCTS"),
  ]);
}
