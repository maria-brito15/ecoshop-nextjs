// Favorites of the signed-in user (REQ-SHOP-04).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ERRORS } from "@/lib/http/responses";
import { listFavorites } from "@/services/store/favorite.service";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  try {
    return NextResponse.json({ favorites: await listFavorites(session.id) });
  } catch (err) {
    return ERRORS.internal("list favorites", err);
  }
}
