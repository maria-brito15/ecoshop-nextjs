// Orders: the user's own, or all of them for an ADMIN with `?scope=all` (REQ-SHOP-06, 07, 17).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ERRORS, mapError } from "@/lib/http/responses";
import { checkoutSchema } from "@/lib/schemas/store";
import { tooManyOrders } from "@/lib/store/limit";
import { checkout, listOrders } from "@/services/store/order.service";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const all = req.nextUrl.searchParams.get("scope") === "all";
  if (all && session.type !== "ADMIN") return ERRORS.forbidden();
  try {
    return NextResponse.json({ orders: await listOrders(session, all) });
  } catch (err) {
    return ERRORS.internal("list orders", err);
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const limited = await tooManyOrders(session.id);
  if (limited) return limited;
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return ERRORS.invalidData(parsed.error.flatten());
  try {
    const { order, created } = await checkout(session.id, parsed.data);
    return NextResponse.json({ order }, { status: created ? 201 : 200 });
  } catch (err) {
    return mapError(err, "Order") ?? ERRORS.internal("create the order", err);
  }
}
