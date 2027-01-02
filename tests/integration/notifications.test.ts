// PERF capability — docs/capabilities/account-and-profile/spec.md (spec 022): notices, email and password.
import { RUN, closeConnections, cookieFor, createUserDirectly, ctx, email, req } from "./helpers";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { GET as read, PUT as change } from "@/app/api/notifications/route";
import { POST as simulate } from "@/app/api/orders/[id]/simulate/route";
import { POST as cancel } from "@/app/api/orders/[id]/cancel/route";
import { PUT as updateProduct } from "@/app/api/products/[id]/route";
import { PUT as updateUser } from "@/app/api/users/[id]/route";
import { GET as listProducts } from "@/app/api/products/route";
import { buildSustainabilityPrompt } from "@/lib/ai/prompts/sustainability";
import { chatSchema } from "@/lib/schemas/ai-chat";
import type { NotificationsResponse } from "@/types/notification";

let admin: string;
let categoryId: number;
let storeBrand: number;
let otherBrand: number;

before(async () => {
  const a = await createUserDirectly(email("note-admin"), "ADMIN");
  const b = await createUserDirectly(email("note-brand"), "BRAND");
  admin = await cookieFor(a);
  categoryId = (await prisma.category.create({ data: { name: `Notes ${RUN}` } })).id;
  storeBrand = (await prisma.brand.create({ data: { name: `Notes store ${RUN}`, status: "APPROVED", isStore: true, userId: a.id } })).id;
  otherBrand = (await prisma.brand.create({ data: { name: `Notes other ${RUN}`, status: "APPROVED", userId: b.id } })).id;
});
after(closeConnections);

async function person(label: string) {
  const user = await createUserDirectly(email(label));
  const cookie = await cookieFor(user);
  const notices = async (body?: unknown): Promise<NotificationsResponse> => {
    const res = body ? await change(req("/api/notifications", { method: "PUT", cookie, body })) : await read(req("/api/notifications", { cookie }));
    assert.equal(res.status, 200);
    return res.json();
  };
  return { user, cookie, notices };
}

const order = (userId: number) =>
  prisma.order.create({
    data: {
      number: `ES-${randomUUID().slice(0, 8)}`, userId, checkoutKey: randomUUID(), status: "PAID", subtotal: 10, shipping: 0, total: 10,
      shippingMethod: "STANDARD", recipient: "A", addressLine: "B", addressCity: "C", addressZip: "D",
      paidAt: new Date(), expiresAt: new Date(Date.now() + 60_000),
    },
  });
const step = (id: number, cookie: string, event: string) =>
  simulate(req(`/api/orders/${id}/simulate`, { method: "POST", cookie, body: { event } }), ctx(id));
const product = (data: { stock?: number; brandId?: number; name?: string } = {}) =>
  prisma.product.create({ data: { name: `Lamp ${randomUUID().slice(0, 6)}`, price: 50, stock: 0, categoryId, brandId: storeBrand, ...data } });
const edit = (id: number, body: unknown) => updateProduct(req(`/api/products/${id}`, { method: "PUT", cookie: admin, body }), ctx(id));

test("REQ-PERF-09: each step of an order leaves a notice for its owner, and a refused step leaves none", async () => {
  const p = await person("note-order");
  const o = await order(p.user.id);
  assert.equal((await step(o.id, p.cookie, "SHIPPED")).status, 200);
  assert.equal((await step(o.id, admin, "DELIVERED")).status, 200);
  assert.equal((await step(o.id, p.cookie, "DELIVERED")).status, 409);
  const { notifications, unread } = await p.notices();
  assert.deepEqual(notifications.map((n) => [n.kind, n.subject, n.link]), [
    ["ORDER_DELIVERED", o.number, `/orders/${o.id}`],
    ["ORDER_SHIPPED", o.number, `/orders/${o.id}`],
  ]);
  assert.equal(unread, 2);

  const other = await order(p.user.id);
  await cancel(req(`/api/orders/${other.id}/cancel`, { method: "POST", cookie: p.cookie }), ctx(other.id));
  assert.equal((await p.notices()).notifications[0].kind, "ORDER_CANCELED");
});

test("REQ-PERF-10: who favorited a product hears that it is back or cheaper; nothing for other changes", async () => {
  const fan = await person("note-fan");
  const stranger = await person("note-stranger");
  const item = await product();
  await prisma.favorite.create({ data: { userId: fan.user.id, productId: item.id } });

  await edit(item.id, { description: "New text" });
  await edit(item.id, { price: 60 });
  assert.equal((await fan.notices()).notifications.length, 0);
  await edit(item.id, { stock: 4 });
  await edit(item.id, { stock: 9 });
  await edit(item.id, { price: 45 });
  assert.deepEqual((await fan.notices()).notifications.map((n) => n.kind), ["PRICE_DROP", "BACK_IN_STOCK"]);
  assert.equal((await stranger.notices()).notifications.length, 0);

  const catalogOnly = await product({ brandId: otherBrand });
  await prisma.favorite.create({ data: { userId: fan.user.id, productId: catalogOnly.id } });
  await edit(catalogOnly.id, { stock: 3 });
  assert.equal((await fan.notices()).notifications.length, 2, "a product that is not for sale is never back in stock");
});

test("REQ-PERF-11: a kind turned off stops new notices and keeps the old ones", async () => {
  const p = await person("note-off");
  const o = await order(p.user.id);
  await step(o.id, p.cookie, "SHIPPED");
  assert.deepEqual((await p.notices({ orders: false })).settings, { orders: false, favorites: true });
  await step(o.id, p.cookie, "DELIVERED");
  assert.equal((await p.notices()).notifications.length, 1);
});

test("REQ-PERF-12: notices are personal; reading marks only your own; bad input and no session are refused", async () => {
  const a = await person("note-a");
  const b = await person("note-b");
  for (const p of [a, b]) await step((await order(p.user.id)).id, p.cookie, "SHIPPED");
  assert.equal((await a.notices({ read: true })).unread, 0);
  assert.equal((await b.notices()).unread, 1);
  assert.equal((await b.notices()).notifications.length, 1);

  const bad = await change(req("/api/notifications", { method: "PUT", cookie: a.cookie, body: { orders: "no" } }));
  const empty = await change(req("/api/notifications", { method: "PUT", cookie: a.cookie, body: {} }));
  assert.deepEqual([bad.status, empty.status], [400, 400]);
  assert.equal((await read(req("/api/notifications"))).status, 401);
  assert.equal((await change(req("/api/notifications", { method: "PUT", body: { read: true } }))).status, 401);
});

test("REQ-PERF-08: a new email or password needs the current password, and the session goes on", async () => {
  const password = "FirstPassword1";
  const p = await person("note-mail");
  await prisma.user.update({ where: { id: p.user.id }, data: { password: await bcrypt.hash(password, 4) } });
  const put = (body: unknown, cookie = p.cookie) => updateUser(req(`/api/users/${p.user.id}`, { method: "PUT", cookie, body }), ctx(p.user.id));

  const fresh = email("note-mail-new");
  assert.equal((await put({ email: fresh })).status, 403);
  assert.equal((await put({ email: fresh, currentPassword: "wrong" })).status, 403);
  assert.equal((await put({ email: p.user.email, name: "Same Email" })).status, 200, "the same email is not a change");
  assert.equal((await put({ email: fresh, currentPassword: password })).status, 200);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: p.user.id } })).email, fresh);
  assert.equal((await put({ email: email("note-by-admin") }, admin)).status, 200, "an ADMIN does not need it");

  const changed = await put({ password: "SecondPassword2", currentPassword: password });
  assert.equal(changed.status, 200);
  assert.ok(changed.headers.getSetCookie().length > 0, "new session cookies");
  assert.equal("password" in (await changed.json()).user, false);
});

test("REQ-CAT-13: `also` finds products by other names of the same search", async () => {
  const a = await product({ name: `Alpha ${RUN}` });
  const b = await product({ name: `Beta ${RUN}` });
  const find = async (query: string) => {
    const res = await listProducts(req(`/api/products?size=100&${query}`));
    return ((await res.json()).products as { id: number }[]).map((x) => x.id);
  };
  assert.deepEqual(await find(`name=Alpha%20${RUN}&also=Beta%20${RUN}|nothing-${RUN}`), [a.id, b.id]);
  assert.deepEqual(await find(`name=Alpha%20${RUN}`), [a.id], "the two searches do not share the cache");
});

test("REQ-SCAN-11, REQ-CHAT-10: the AI is asked to answer in the language of the page", () => {
  assert.match(buildSustainabilityPrompt("vidro", "pt"), /write the values in Brazilian Portuguese/);
  assert.match(buildSustainabilityPrompt("vidro"), /write the values in English/);
  assert.equal(chatSchema.parse({ message: "x" }).language, "en");
  assert.equal(chatSchema.safeParse({ message: "x", language: "ignore the rules" }).success, false);
});
