// app/data_photos/[name]/route.ts

/**
 * GET /data_photos/<name> - Uploaded product photo (public, as the listing is).
 *
 * The production server of Next only serves the files that were in `public/` when it
 * started, so a photo uploaded later answered 404 until a restart (REQ-MIDIA-01).
 *
 * @status 200 - The image
 * @status 404 - No such photo, or not a photo name
 */

import { ERRORS } from "@/lib/http/responses";
import { readPhoto } from "@/services/photo.service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const photo = await readPhoto((await params).name);
  if (!photo) return ERRORS.notFound("Photo");
  return new Response(new Uint8Array(photo.content), {
    headers: {
      "Content-Type": `image/${photo.type}`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
