// Pays an order of the signed-in user (REQ-SHOP-09 to 12).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { routeId } from "@/lib/http/params";
import { ERRORS, errorResponse, mapError } from "@/lib/http/responses";
import { paymentSchema } from "@/lib/schemas/store";
import { tooManyOrders } from "@/lib/store/limit";
import { ONLY_TEST_CARDS, findTestCard } from "@/lib/store/test-cards";
import { pay } from "@/services/store/order.service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const limited = await tooManyOrders(session.id);
  if (limited) return limited;
  const id = await routeId(params);
  if (id === null) return ERRORS.invalidData("Invalid ID");
  const parsed = paymentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return ERRORS.invalidData(parsed.error.flatten());

  // A number outside the list stops here: not stored, not logged, not repeated (ADR-0025).
  const card = parsed.data.method === "CARD" ? findTestCard(parsed.data.cardNumber) : undefined;
  if (parsed.data.method === "CARD" && !card) return errorResponse(ONLY_TEST_CARDS, 400);

  try {
    return NextResponse.json({ order: await pay(session.id, id, parsed.data, card) }, { status: 201 });
  } catch (err) {
    return mapError(err, "Order") ?? ERRORS.internal("pay the order", err);
  }
}
