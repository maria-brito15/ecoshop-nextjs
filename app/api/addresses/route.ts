// Made-up addresses of the signed-in user (REQ-SHOP-05).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ERRORS, mapError } from "@/lib/http/responses";
import { newAddressSchema } from "@/lib/schemas/store";
import { generateAddress, listAddresses } from "@/services/store/address.service";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  try {
    return NextResponse.json({ addresses: await listAddresses(session.id) });
  } catch (err) {
    return ERRORS.internal("list addresses", err);
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const parsed = newAddressSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return ERRORS.invalidData(parsed.error.flatten());
  try {
    return NextResponse.json({ address: await generateAddress(session.id, parsed.data.label) }, { status: 201 });
  } catch (err) {
    return mapError(err, "Address") ?? ERRORS.internal("create the address", err);
  }
}
