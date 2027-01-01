// Cart of the signed-in user (REQ-SHOP-01 to 03).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ERRORS, mapError } from "@/lib/http/responses";
import { cartItemSchema } from "@/lib/schemas/store";
import { getCart, setCartItem } from "@/services/store/cart.service";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  try {
    return NextResponse.json({ cart: await getCart(session.id) });
  } catch (err) {
    return ERRORS.internal("fetch the cart", err);
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const parsed = cartItemSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return ERRORS.invalidData(parsed.error.flatten());
  try {
    const { productId, quantity } = parsed.data;
    return NextResponse.json({ cart: await setCartItem(session.id, productId, quantity) });
  } catch (err) {
    return mapError(err, "Cart") ?? ERRORS.internal("update the cart", err);
  }
}
