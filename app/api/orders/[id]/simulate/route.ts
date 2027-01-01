// Plays the part of the bank and of the carrier (REQ-SHOP-09, 14; ADR-0025).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { routeId } from "@/lib/http/params";
import { ERRORS, mapError } from "@/lib/http/responses";
import { simulateSchema } from "@/lib/schemas/store";
import { simulate } from "@/services/store/order.service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const id = await routeId(params);
  if (id === null) return ERRORS.invalidData("Invalid ID");
  const parsed = simulateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return ERRORS.invalidData(parsed.error.flatten());
  try {
    return NextResponse.json({ order: await simulate(session, id, parsed.data.event) });
  } catch (err) {
    return mapError(err, "Order") ?? ERRORS.internal("update the order", err);
  }
}
