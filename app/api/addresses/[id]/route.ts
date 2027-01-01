// Label, default and removal of an address of the signed-in user (REQ-SHOP-05).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { routeId } from "@/lib/http/params";
import { ERRORS, mapError } from "@/lib/http/responses";
import { updateAddressSchema } from "@/lib/schemas/store";
import { deleteAddress, updateAddress } from "@/services/store/address.service";

type Context = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Context) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const id = await routeId(params);
  if (id === null) return ERRORS.invalidData("Invalid ID");
  const parsed = updateAddressSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return ERRORS.invalidData(parsed.error.flatten());
  try {
    await updateAddress(session.id, id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return mapError(err, "Address") ?? ERRORS.internal("update the address", err);
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  const id = await routeId(params);
  if (id === null) return ERRORS.invalidData("Invalid ID");
  try {
    await deleteAddress(session.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return mapError(err, "Address") ?? ERRORS.internal("delete the address", err);
  }
}
