// SHOP capability — docs/capabilities/simulated-store/spec.md (spec 019, ADR-0025)
import { RUN, closeConnections, cookieFor, createUserDirectly, ctx, email, req } from "./helpers";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db";
import { GET as readCart, PUT as putCart } from "@/app/api/cart/route";
import { GET as listFavorites } from "@/app/api/favorites/route";
import { DELETE as unfavorite, PUT as favorite } from "@/app/api/favorites/[id]/route";
import { GET as listAddresses, POST as newAddress } from "@/app/api/addresses/route";
import { DELETE as deleteAddress, PUT as updateAddress } from "@/app/api/addresses/[id]/route";
import { GET as listOrders, POST as checkout } from "@/app/api/orders/route";
import { GET as readOrder } from "@/app/api/orders/[id]/route";
import { POST as pay } from "@/app/api/orders/[id]/payments/route";
import { POST as simulate } from "@/app/api/orders/[id]/simulate/route";
import { POST as cancel } from "@/app/api/orders/[id]/cancel/route";
import { GET as readReceipt } from "@/app/api/orders/[id]/receipt/route";
import { GET as readProduct } from "@/app/api/products/[id]/route";
import { POST as createProduct } from "@/app/api/products/route";
import { DELETE as deleteUser } from "@/app/api/users/[id]/route";
import { expireOrders } from "@/services/store/order.service";
import { ORDER_LIMIT } from "@/lib/store/limit";
import { STORE_BRAND, seedStore } from "@/prisma/seed-store";
import { TEST_CARDS } from "@/lib/store/test-cards";
import type { Cart, StoreOrder } from "@/types/store";

let categoryId: number;
let storeBrand: number;
let otherBrand: number;
let admin: string;
const APPROVED = TEST_CARDS[0].number;
const DECLINED = TEST_CARDS[2].number;

before(async () => {
  const a = await createUserDirectly(email("shop-admin"), "ADMIN");
  const b = await createUserDirectly(email("shop-brand"), "BRAND");
  admin = await cookieFor(a);
  categoryId = (await prisma.category.create({ data: { name: `Shop ${RUN}` } })).id;
  storeBrand = (await prisma.brand.create({ data: { name: `Store ${RUN}`, status: "APPROVED", isStore: true, userId: a.id } })).id;
  otherBrand = (await prisma.brand.create({ data: { name: `Other ${RUN}`, status: "APPROVED", userId: b.id } })).id;
});
after(closeConnections);

const product = (data: { stock?: number; price?: number; brandId?: number } = {}) =>
  prisma.product.create({
    data: { name: `Tote ${randomUUID().slice(0, 6)}`, price: 49.9, stock: 5, categoryId, brandId: storeBrand, ...data },
  });
const stockOf = async (id: number) => (await prisma.product.findUniqueOrThrow({ where: { id } })).stock;

let people = 0;
async function buyer() {
  const user = await createUserDirectly(email(`shop-${++people}`));
  const cookie = await cookieFor(user);
  const call = async (handler: (...a: never[]) => Promise<Response>, url: string, opts: { method?: string; body?: unknown; id?: number | string } = {}) => {
    const { id, ...rest } = opts;
    const args = [req(url, { cookie, ...rest }), ...(id === undefined ? [] : [ctx(id)])];
    const res = await handler(...(args as never[]));
    return { status: res.status, body: await res.json() };
  };
  return {
    user,
    cookie,
    call,
    put: (productId: number, quantity: number) => call(putCart, "/api/cart", { method: "PUT", body: { productId, quantity } }),
    async cart(): Promise<Cart> {
      return (await call(readCart, "/api/cart")).body.cart;
    },
    async address(): Promise<number> {
      return (await call(newAddress, "/api/addresses", { method: "POST", body: {} })).body.address.id;
    },
    async checkout(over: Record<string, unknown> = {}) {
      const total = (await this.cart()).shipping.find((s) => s.method === (over.shippingMethod ?? "STANDARD"))!.total;
      const body = { addressId: await this.address(), shippingMethod: "STANDARD", checkoutKey: randomUUID(), expectedTotal: total, ...over };
      return call(checkout, "/api/orders", { method: "POST", body });
    },
    async order(productId: number, quantity = 1): Promise<StoreOrder> {
      await this.put(productId, quantity);
      const res = await this.checkout();
      assert.equal(res.status, 201, JSON.stringify(res.body));
      return res.body.order;
    },
    pay: (id: number, body: unknown) => call(pay, `/api/orders/${id}/payments`, { method: "POST", body, id }),
    event: (id: number, event: string) => call(simulate, `/api/orders/${id}/simulate`, { method: "POST", body: { event }, id }),
    cancel: (id: number) => call(cancel, `/api/orders/${id}/cancel`, { method: "POST", id }),
    receipt: (id: number) => call(readReceipt, `/api/orders/${id}/receipt`, { id }),
    read: (id: number) => call(readOrder, `/api/orders/${id}`, { id }),
  };
}

test("REQ-SHOP-01: only products of the store brand go into the cart", async () => {
  const b = await buyer();
  const other = await product({ brandId: otherBrand });
  assert.equal((await b.put(other.id, 1)).status, 409);
  assert.equal((await b.put(99_999_999, 1)).status, 404);
  assert.equal((await b.put((await product()).id, 1)).status, 200);
  assert.equal((await b.cart()).items.length, 1);
});

test("REQ-SHOP-02: quantity stays within 1 to 10 and the stock; 0 removes", async () => {
  const b = await buyer();
  const few = await product({ stock: 3 });
  assert.equal((await b.put(few.id, 4)).status, 409);
  assert.equal((await b.put(few.id, 3)).body.cart.count, 3);
  assert.equal((await b.put((await product({ stock: 50 })).id, 11)).status, 400);
  assert.equal((await b.put(few.id, -1)).status, 400);
  assert.equal((await b.put(few.id, 1.5)).status, 400);
  assert.equal((await b.put(few.id, 0)).body.cart.count, 0);
});

test("REQ-SHOP-03: totals come from the server, in exact cents, and a different total is refused", async () => {
  const b = await buyer();
  const p = await product({ price: 0.1, stock: 9 });
  await b.put(p.id, 3);
  const cart = await b.cart();
  assert.equal(cart.subtotal, 0.3);
  assert.deepEqual(cart.shipping.map((s) => s.total), [15.2, 30.2]);
  assert.equal((await b.checkout({ expectedTotal: 1 })).status, 409);
  assert.equal(await stockOf(p.id), 9, "a refused checkout takes no stock");
  assert.equal((await b.cart()).count, 3, "and keeps the cart");
  const big = await product({ price: 150 });
  await b.put(big.id, 1);
  assert.equal((await b.cart()).shipping[0].price, 0, "standard shipping is free from R$ 150");
});

test("REQ-SHOP-04: a favorite is kept once, for any product, and can be removed", async () => {
  const b = await buyer();
  const p = await product({ brandId: otherBrand });
  const url = `/api/favorites/${p.id}`;
  await b.call(favorite, url, { method: "PUT", id: p.id });
  assert.equal((await b.call(favorite, url, { method: "PUT", id: p.id })).status, 200);
  const { favorites } = (await b.call(listFavorites, "/api/favorites")).body;
  assert.deepEqual(favorites.map((f: { id: number; forSale: boolean }) => [f.id, f.forSale]), [[p.id, false]]);
  await b.call(unfavorite, url, { method: "DELETE", id: p.id });
  assert.equal((await b.call(listFavorites, "/api/favorites")).body.favorites.length, 0);
  assert.equal((await b.call(favorite, "/api/favorites/99999999", { method: "PUT", id: 99999999 })).status, 404);
});

test("REQ-SHOP-05: addresses are generated and a typed one is ignored", async () => {
  const b = await buyer();
  const typed = { label: "WORK", street: "My real street", recipient: "Real Name", zip: "30110-000" };
  const res = await b.call(newAddress, "/api/addresses", { method: "POST", body: typed });
  assert.equal(res.status, 201);
  assert.match(res.body.address.zip, /^00000-\d{3}$/);
  const stored = await prisma.address.findUniqueOrThrow({ where: { id: res.body.address.id } });
  assert.doesNotMatch(JSON.stringify(stored), /real/i);
  const second = await b.address();
  await b.call(updateAddress, `/api/addresses/${second}`, { method: "PUT", body: { isDefault: true }, id: second });
  let { addresses } = (await b.call(listAddresses, "/api/addresses")).body;
  assert.deepEqual(addresses.map((a: { isDefault: boolean }) => a.isDefault), [true, false]);
  await b.call(deleteAddress, `/api/addresses/${second}`, { method: "DELETE", id: second });
  ({ addresses } = (await b.call(listAddresses, "/api/addresses")).body);
  assert.deepEqual(addresses.map((a: { isDefault: boolean }) => a.isDefault), [true], "another one becomes the default");
  for (let i = 0; i < 4; i++) await b.address();
  assert.equal((await b.call(newAddress, "/api/addresses", { method: "POST", body: {} })).status, 409);
});

test("REQ-SHOP-06: checkout copies prices, takes the stock and empties the cart", async () => {
  const b = await buyer();
  const p = await product({ price: 20, stock: 5 });
  await readProduct(req(`/api/products/${p.id}`), ctx(p.id)); // fills the cache
  const order = await b.order(p.id, 2);
  assert.match(order.number, /^ES-[2-9A-Z]{8}$/);
  assert.deepEqual([order.subtotal, order.shipping, order.total], [40, 14.9, 54.9]);
  assert.equal(await stockOf(p.id), 3);
  const shown = await (await readProduct(req(`/api/products/${p.id}`), ctx(p.id))).json();
  assert.equal(shown.product.stock, 3, "the product page shows the new stock at once");
  assert.equal((await b.cart()).count, 0);
  await prisma.product.update({ where: { id: p.id }, data: { price: 99, name: "Renamed" } });
  const after = (await b.read(order.id)).body.order;
  assert.deepEqual([after.items[0].unitPrice, after.items[0].name], [20, p.name]);
  await prisma.product.delete({ where: { id: p.id } });
  assert.equal((await b.read(order.id)).body.order.items[0].name, p.name, "the order survives the product");
  assert.equal((await b.call(checkout, "/api/orders", { method: "POST", body: { addressId: await b.address(), shippingMethod: "STANDARD", checkoutKey: randomUUID(), expectedTotal: 0 } })).status, 409, "empty cart");
});

test("REQ-SHOP-07: the same checkout sent twice makes one order", async () => {
  const b = await buyer();
  const p = await product({ stock: 5 });
  await b.put(p.id, 1);
  const body = { addressId: await b.address(), shippingMethod: "EXPRESS", checkoutKey: randomUUID(), expectedTotal: (await b.cart()).shipping[1].total };
  const send = () => b.call(checkout, "/api/orders", { method: "POST", body });
  const both = await Promise.all([send(), send()]);
  const again = await send();
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 201]);
  assert.equal(new Set([...both, again].map((r) => r.body.order.id)).size, 1);
  assert.equal(await stockOf(p.id), 4);
});

test("REQ-SHOP-08: the last unit is sold once", async () => {
  const p = await product({ stock: 1 });
  const buyers = await Promise.all([buyer(), buyer(), buyer()]);
  for (const b of buyers) await b.put(p.id, 1);
  const results = await Promise.all(buyers.map((b) => b.checkout()));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
  assert.equal(await stockOf(p.id), 0);
});

test("REQ-SHOP-09: Pix and boleto codes say they are a simulation and wait for the confirmation", async () => {
  const b = await buyer();
  const order = await b.order((await product()).id);
  assert.equal((await b.event(order.id, "PAYMENT_CONFIRMED")).status, 409, "no method chosen yet");
  const boleto = (await b.pay(order.id, { method: "BOLETO" })).body.order;
  assert.match(boleto.payment.code, /^00000\.00000 /);
  const pix = (await b.pay(order.id, { method: "PIX" })).body.order;
  assert.equal(pix.status, "PENDING_PAYMENT");
  assert.match(pix.payment.code, /^SIMULATION-NOT-A-PAYMENT\/PIX\/ES-/);
  const paid = (await b.event(order.id, "PAYMENT_CONFIRMED")).body.order;
  assert.deepEqual([paid.status, paid.payment.method, paid.payment.status], ["PAID", "PIX", "APPROVED"]);
  const all = await prisma.payment.findMany({ where: { orderId: order.id }, orderBy: { id: "asc" } });
  assert.deepEqual(all.map((x) => x.status), ["CANCELED", "APPROVED"], "the boleto code was replaced");
});

test("REQ-SHOP-10: a card outside the test list is refused, not stored and not repeated", async () => {
  const b = await buyer();
  const order = await b.order((await product()).id);
  const outside = "4111111111111111";
  const res = await b.pay(order.id, { method: "CARD", cardNumber: outside });
  assert.equal(res.status, 400);
  assert.doesNotMatch(JSON.stringify(res.body), /1111/);
  assert.equal(await prisma.payment.count({ where: { orderId: order.id } }), 0);
  const ok = await b.pay(order.id, { method: "CARD", cardNumber: "4242 4242 4242 4242", cvc: "123", holder: "Real Name", installments: 3 });
  assert.equal(ok.body.order.status, "PAID");
  const row = await prisma.payment.findFirstOrThrow({ where: { orderId: order.id } });
  assert.deepEqual([row.cardBrand, row.cardLast4, row.installments], ["Visa", "4242", 3]);
  assert.doesNotMatch(JSON.stringify(row), /42424242|Real Name|"123"/);
  assert.equal((await b.pay(order.id, { method: "CARD", cardNumber: APPROVED, installments: 7 })).status, 400);
});

test("REQ-SHOP-11: after a declined card the order waits for another try", async () => {
  const b = await buyer();
  const order = await b.order((await product()).id);
  const first = (await b.pay(order.id, { method: "CARD", cardNumber: DECLINED })).body.order;
  assert.deepEqual([first.status, first.payment.status], ["PENDING_PAYMENT", "DECLINED"]);
  assert.ok(first.payment.message);
  assert.equal((await b.event(order.id, "PAYMENT_CONFIRMED")).status, 409, "a declined card cannot be confirmed");
  const both = await Promise.all([1, 2].map(() => b.pay(order.id, { method: "CARD", cardNumber: APPROVED })));
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409], "two clicks pay once");
  assert.equal(await prisma.payment.count({ where: { orderId: order.id, status: "APPROVED" } }), 1);
});

test("REQ-SHOP-12: PayPal uses a made-up payer", async () => {
  const b = await buyer();
  const order = await b.order((await product()).id);
  const paid = (await b.pay(order.id, { method: "PAYPAL", email: b.user.email, password: "secret" })).body.order;
  assert.match(paid.payment.payerAccount, /@paypal-simulation\.example$/);
  assert.equal((await b.event(order.id, "PAYMENT_CONFIRMED")).body.order.status, "PAID");
});

test("REQ-SHOP-13: the receipt exists only after the payment and says it is a simulation", async () => {
  const b = await buyer();
  const order = await b.order((await product()).id);
  assert.equal((await b.receipt(order.id)).status, 409);
  await b.pay(order.id, { method: "CARD", cardNumber: APPROVED });
  const { receipt } = (await b.receipt(order.id)).body;
  assert.equal(receipt.simulated, true);
  assert.equal(receipt.number, `SIM-${order.number}`);
  assert.match(receipt.notice, /no fiscal value/);
  await b.cancel(order.id);
  assert.equal((await b.receipt(order.id)).status, 409, "a refunded order has no receipt");
});

test("REQ-SHOP-14: an order only moves paid → shipped → delivered", async () => {
  const b = await buyer();
  const order = await b.order((await product()).id);
  assert.equal((await b.event(order.id, "SHIPPED")).status, 409);
  await b.pay(order.id, { method: "CARD", cardNumber: APPROVED });
  assert.equal((await b.event(order.id, "DELIVERED")).status, 409);
  assert.equal((await b.event(order.id, "SHIPPED")).body.order.status, "SHIPPED");
  assert.equal((await b.event(order.id, "DELIVERED")).body.order.status, "DELIVERED");
  assert.equal((await b.event(order.id, "SHIPPED")).status, 409);
  assert.equal((await b.event(order.id, "REFUNDED")).status, 400);
});

test("REQ-SHOP-15: canceling returns the stock once and refunds; a shipped order stays", async () => {
  const b = await buyer();
  const p = await product({ stock: 5 });
  const order = await b.order(p.id, 2);
  await b.pay(order.id, { method: "CARD", cardNumber: APPROVED });
  const both = await Promise.all([b.cancel(order.id), b.cancel(order.id)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  assert.equal(await stockOf(p.id), 5);
  assert.equal((await b.read(order.id)).body.order.payment.status, "REFUNDED");
  const sent = await b.order(p.id, 1);
  await b.pay(sent.id, { method: "CARD", cardNumber: APPROVED });
  await b.event(sent.id, "SHIPPED");
  assert.equal((await b.cancel(sent.id)).status, 409);
  assert.equal(await stockOf(p.id), 4);
});

test("REQ-SHOP-16: an unpaid order expires, returns the stock and cannot be paid", async () => {
  const b = await buyer();
  const p = await product({ stock: 2 });
  const order = await b.order(p.id, 2);
  await b.pay(order.id, { method: "PIX" });
  assert.ok(new Date(order.expiresAt).getTime() - new Date(order.createdAt).getTime() > 29 * 60_000);
  await prisma.order.update({ where: { id: order.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  await Promise.all([expireOrders(), expireOrders()]);
  assert.equal(await stockOf(p.id), 2);
  assert.equal((await b.read(order.id)).body.order.status, "EXPIRED");
  assert.equal((await b.event(order.id, "PAYMENT_CONFIRMED")).status, 409);
  assert.equal((await b.pay(order.id, { method: "PIX" })).status, 409);
});

test("REQ-SHOP-17: no session is 401, someone else's data is 404, an ADMIN reaches every order", async () => {
  const [owner, stranger] = [await buyer(), await buyer()];
  const order = await owner.order((await product()).id);
  const address = await owner.address();
  for (const res of [
    await readCart(req("/api/cart")),
    await listFavorites(req("/api/favorites")),
    await listAddresses(req("/api/addresses")),
    await listOrders(req("/api/orders")),
    await readOrder(req(`/api/orders/${order.id}`), ctx(order.id)),
    await simulate(req(`/api/orders/${order.id}/simulate`, { method: "POST", body: { event: "SHIPPED" } }), ctx(order.id)),
  ]) assert.equal(res.status, 401);

  assert.equal((await stranger.read(order.id)).status, 404);
  assert.equal((await stranger.receipt(order.id)).status, 404);
  assert.equal((await stranger.cancel(order.id)).status, 404);
  assert.equal((await stranger.pay(order.id, { method: "PIX" })).status, 404);
  assert.equal((await stranger.event(order.id, "PAYMENT_CONFIRMED")).status, 404);
  assert.equal((await stranger.call(deleteAddress, `/api/addresses/${address}`, { method: "DELETE", id: address })).status, 404);
  await stranger.put((await product()).id, 1);
  assert.equal((await stranger.checkout({ addressId: address })).status, 404, "another person's address");
  assert.equal((await stranger.call(listOrders, "/api/orders")).body.orders.length, 0);
  assert.equal((await stranger.call(listOrders, "/api/orders?scope=all")).status, 403);

  const all = await (await listOrders(req("/api/orders?scope=all", { cookie: admin }))).json();
  assert.ok(all.orders.some((o: StoreOrder) => o.id === order.id));
  await owner.pay(order.id, { method: "PIX" });
  const moved = await simulate(req(`/api/orders/${order.id}/simulate`, { method: "POST", cookie: admin, body: { event: "PAYMENT_CONFIRMED" } }), ctx(order.id));
  assert.equal((await moved.json()).order.status, "PAID");
});

test("REQ-SHOP-15: deleting an account returns the stock of what had not shipped", async () => {
  const b = await buyer();
  const p = await product({ stock: 3 });
  await b.order(p.id, 2);
  const res = await deleteUser(req(`/api/users/${b.user.id}`, { method: "DELETE", cookie: admin }), ctx(b.user.id));
  assert.equal(res.status, 200);
  assert.equal(await stockOf(p.id), 3);
  assert.equal(await prisma.order.count({ where: { userId: b.user.id } }), 0);
});

test("REQ-SHOP-19: the 31st order attempt in a minute is refused", async () => {
  const b = await buyer();
  const send = () => b.call(checkout, "/api/orders", { method: "POST", body: {} });
  for (let i = 0; i < ORDER_LIMIT; i++) assert.equal((await send()).status, 400);
  assert.equal((await send()).status, 429);
});

test("REQ-SHOP-20: the store seed has no demo users and changes nothing when repeated", async () => {
  // The brand needs an ADMIN without one; an empty database has none.
  if (!(await prisma.brand.findUnique({ where: { name: STORE_BRAND } }))) await createUserDirectly(email("store-owner"), "ADMIN");
  await seedStore(prisma);
  const count = () => Promise.all([prisma.user.count(), prisma.brand.count(), prisma.product.count()]);
  const first = await count();
  await seedStore(prisma);
  assert.deepEqual(await count(), first);
  const brand = await prisma.brand.findUniqueOrThrow({ where: { name: STORE_BRAND }, include: { _count: { select: { products: true } } } });
  assert.deepEqual([brand.isStore, brand._count.products], [true, 8]);
  const compose = fs.readFileSync("docker-compose.prod.yml", "utf8");
  assert.match(compose, /seed-store:[\s\S]*?profiles: \["bootstrap"\][\s\S]*?prisma\/seed-store\.ts/);
});

test("REQ-SHOP-18: every store screen carries the simulation notice", () => {
  const islands = path.join(process.cwd(), "web", "src", "islands");
  for (const name of ["CartPage", "CheckoutPage", "OrderPage", "OrdersPage", "AddressesPage"]) {
    assert.match(fs.readFileSync(path.join(islands, `${name}.tsx`), "utf8"), /<SimulationNotice/, name);
  }
  assert.match(fs.readFileSync(path.join(islands, "ReceiptPage.tsx"), "utf8"), /receipt\.notice/);
});

test("REQ-PROD-08: an ADMIN sets the stock; an invalid stock is refused", async () => {
  const base = { name: `Stock ${RUN}`, price: 10, categoryId, brandId: storeBrand };
  const send = (stock: unknown) => createProduct(req("/api/products", { method: "POST", cookie: admin, body: { ...base, stock } }));
  const created = await send(7);
  assert.equal(created.status, 201);
  assert.equal((await created.json()).product.stock, 7);
  assert.equal((await send(-1)).status, 400);
  assert.equal((await send(1.5)).status, 400);
});
