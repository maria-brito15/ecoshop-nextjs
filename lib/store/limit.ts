// Write limit of the simulated store (REQ-SHOP-19): an order holds stock for 30 minutes, so
// creating and paying orders is limited per person.
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

export const ORDER_LIMIT = 30;

export async function tooManyOrders(userId: number): Promise<NextResponse | null> {
  const { blocked } = await rateLimit(`store:${userId}`, { limit: ORDER_LIMIT, windowSeconds: 60 });
  return blocked ? NextResponse.json({ error: "Too many attempts. Wait 1 minute and try again." }, { status: 429 }) : null;
}
