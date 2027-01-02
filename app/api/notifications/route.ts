// Notices of the signed-in user and which ones they want (REQ-PERF-09 to 12).
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ERRORS, mapError } from "@/lib/http/responses";
import { updateNotificationsSchema } from "@/lib/schemas/notification";
import { listNotifications, updateNotifications } from "@/services/notification.service";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  try {
    return NextResponse.json(await listNotifications(session.id));
  } catch (err) {
    return mapError(err, "User") ?? ERRORS.internal("list notifications", err);
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return ERRORS.unauthorized();
  try {
    const parsed = updateNotificationsSchema.safeParse(await req.json());
    if (!parsed.success) return ERRORS.invalidData(parsed.error.flatten());
    return NextResponse.json(await updateNotifications(session.id, parsed.data));
  } catch (err) {
    return mapError(err, "User") ?? ERRORS.internal("update notifications", err);
  }
}
