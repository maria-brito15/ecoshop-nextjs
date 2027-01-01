// Simulated receipt of a paid order (REQ-SHOP-13).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { routeId } from "@/lib/http/params";
import { ERRORS, mapError } from "@/lib/http/responses";
import { getReceipt } from "@/services/store/order.service";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const id = await routeId(params);
  if (id === null) return ERRORS.invalidData("Invalid ID");
  try {
    return NextResponse.json({ receipt: await getReceipt(session, id) });
  } catch (err) {
    return mapError(err, "Order") ?? ERRORS.internal("fetch the receipt", err);
  }
}
