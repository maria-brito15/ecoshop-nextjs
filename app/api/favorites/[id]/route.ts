// Adds and removes a favorite; `id` is the product (REQ-SHOP-04).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { routeId } from "@/lib/http/params";
import { ERRORS, mapError } from "@/lib/http/responses";
import { addFavorite, removeFavorite } from "@/services/store/favorite.service";

type Context = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Context) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const id = await routeId(params);
  if (id === null) return ERRORS.invalidData("Invalid ID");
  try {
    await addFavorite(session.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return mapError(err, "Favorite") ?? ERRORS.internal("add the favorite", err);
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const id = await routeId(params);
  if (id === null) return ERRORS.invalidData("Invalid ID");
  try {
    await removeFavorite(session.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return ERRORS.internal("remove the favorite", err);
  }
}
