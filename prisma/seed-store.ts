// prisma/seed-store.ts
//
// Catalog of the EcoShop brand, the one that can be bought in the simulated store (spec 019).
// Idempotent and never deletes: the brand is created once, and the products only if the
// brand has none. `seed.ts` calls it; `npm run seed:store` runs only the catalog part, for a
// database that must not receive demo users.
// The brand belongs to an ADMIN who has no brand yet.

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { fakeAddress } from "../lib/store/fake-address";
import { PAYMENT_WINDOW_MS, orderNumber, shippingCents, toCents } from "../lib/store/rules";
import { TEST_CARDS } from "../lib/store/test-cards";

export const STORE_BRAND = "EcoShop";

const PRODUCTS = [
  { name: "Everyday Tote Bag", description: "100% organic cotton, long straps, folds into its own pocket.", price: 49.9, stock: 40, category: "Sustainable Clothing" },
  { name: "Hemp Work Shirt", description: "Hemp fabric with coconut buttons. Straight cut.", price: 159.9, stock: 18, category: "Sustainable Clothing" },
  { name: "Cork Sole Sandals", description: "Cork sole and straps, sewn by hand.", price: 189.9, stock: 12, category: "Eco-Friendly Footwear" },
  { name: "Travel Cutlery Kit", description: "Bamboo fork, knife, spoon and straw in a cloth roll.", price: 39.9, stock: 60, category: "Home and Decor" },
  { name: "Pantry Jar, 1 litre", description: "Glass jar with an airtight lid.", price: 34.9, stock: 35, category: "Home and Decor" },
  { name: "Daily Water Bottle", description: "Stainless steel, 600 ml, single wall.", price: 89.9, stock: 25, category: "Home and Decor" },
  { name: "Dotted Notebook", description: "Recycled paper, 120 pages, stitched spine.", price: 24.9, stock: 80, category: "Home and Decor" },
  { name: "Bath Towel, limited run", description: "Linen towel, woven in one small batch.", price: 119.9, stock: 1, category: "Home and Decor" },
];

export async function seedStore(prisma: PrismaClient): Promise<void> {
  const existing = await prisma.brand.findUnique({ where: { name: STORE_BRAND } });
  const owner = existing ? null : await prisma.user.findFirst({ where: { type: "ADMIN", brand: null }, orderBy: { id: "asc" } });
  if (!existing && !owner) {
    console.log("Store skipped: it needs an ADMIN without a brand.");
    return;
  }
  const brand =
    existing ??
    (await prisma.brand.create({
      data: {
        name: STORE_BRAND,
        description: "Our own line. The purchase is a simulation: nothing is charged or delivered.",
        status: "APPROVED",
        isStore: true,
        userId: owner!.id,
      },
    }));
  if (!brand.isStore) {
    console.log(`Store skipped: a brand named ${STORE_BRAND} already exists and is not the store.`);
    return;
  }
  if ((await prisma.product.count({ where: { brandId: brand.id } })) > 0) return;

  for (const { category, ...data } of PRODUCTS) {
    const { id } = await prisma.category.upsert({ where: { name: category }, update: {}, create: { name: category } });
    await prisma.product.create({ data: { ...data, categoryId: id, brandId: brand.id } });
  }
  console.log(`Store created with ${PRODUCTS.length} products.`);
}

const DAY = 24 * 60 * 60 * 1000;

/** Purchases, favorites and addresses of a demo customer, so the account pages are not empty. */
export async function seedDemoAccount(prisma: PrismaClient, email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  const products = await prisma.product.findMany({ where: { brand: { name: STORE_BRAND, isStore: true } }, orderBy: { id: "asc" } });
  if (!user || products.length < 4) return;
  const used = await prisma.user.findFirst({
    where: { id: user.id, OR: [{ orders: { some: {} } }, { addresses: { some: {} } }, { favorites: { some: {} } }] },
  });
  if (used) return;

  const home = fakeAddress();
  await prisma.address.createMany({
    data: [
      { ...home, userId: user.id, label: "HOME", isDefault: true },
      { ...fakeAddress(), userId: user.id, label: "WORK" },
    ],
  });
  const others = await prisma.product.findMany({ where: { brand: { isStore: false } }, take: 2, orderBy: { id: "asc" } });
  await prisma.favorite.createMany({
    data: [products[1], products[3], ...others].map((p) => ({ userId: user.id, productId: p.id })),
  });

  const card = TEST_CARDS[0];
  const purchases = [
    { status: "DELIVERED" as const, daysAgo: 34, lines: [{ product: products[0], quantity: 2 }, { product: products[3], quantity: 1 }] },
    { status: "SHIPPED" as const, daysAgo: 2, lines: [{ product: products[1], quantity: 1 }] },
  ];
  for (const { status, daysAgo, lines } of purchases) {
    const at = new Date(Date.now() - daysAgo * DAY);
    const subtotal = lines.reduce((sum, l) => sum + toCents(l.product.price) * l.quantity, 0);
    const shipping = shippingCents("STANDARD", subtotal);
    const total = (subtotal + shipping) / 100;
    await prisma.order.create({
      data: {
        number: orderNumber(),
        userId: user.id,
        checkoutKey: crypto.randomUUID(),
        status,
        subtotal: subtotal / 100,
        shipping: shipping / 100,
        total,
        shippingMethod: "STANDARD",
        recipient: home.recipient,
        addressLine: `${home.street}, ${home.number}, ${home.district}`,
        addressCity: `${home.city}, ${home.state}`,
        addressZip: home.zip,
        createdAt: at,
        expiresAt: new Date(at.getTime() + PAYMENT_WINDOW_MS),
        paidAt: at,
        shippedAt: new Date(at.getTime() + DAY),
        deliveredAt: status === "DELIVERED" ? new Date(at.getTime() + 6 * DAY) : null,
        items: {
          create: lines.map(({ product, quantity }) => ({
            productId: product.id,
            name: product.name,
            description: product.description,
            unitPrice: product.price,
            quantity,
          })),
        },
        payments: {
          create: {
            method: "CARD",
            status: "APPROVED",
            amount: total,
            cardBrand: card.brand,
            cardLast4: card.number.slice(-4),
            createdAt: at,
            confirmedAt: at,
          },
        },
      },
    });
  }
  const orders = await prisma.order.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } });
  await prisma.notification.createMany({
    data: [
      { kind: "ORDER_DELIVERED" as const, order: orders[0], readAt: new Date() },
      { kind: "ORDER_SHIPPED" as const, order: orders[1], readAt: null },
    ].map(({ kind, order, readAt }) => ({
      userId: user.id,
      kind,
      readAt,
      subject: order.number,
      link: `/orders/${order.id}`,
      createdAt: order.deliveredAt ?? order.shippedAt ?? order.createdAt,
    })),
  });
  console.log("Demo account filled with made-up purchases, favorites and addresses.");
}

if (process.argv[1]?.endsWith("seed-store.ts")) {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  seedStore(prisma)
    .catch((err) => {
      console.error("Error running the store seed:", err);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
