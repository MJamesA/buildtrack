import type { NextRequest } from "next/server";
import { isLocalDriver, readLocal, storage } from "@/lib/storage";

// Serves files for the local storage driver. For the S3 driver we redirect to a
// (possibly presigned) object URL.
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const objectKey = key.join("/");

  if (!isLocalDriver) {
    const url = await storage.url(objectKey);
    return Response.redirect(url, 307);
  }

  try {
    const buf = await readLocal(objectKey);
    const ext = objectKey.split(".").pop()?.toLowerCase();
    const mime =
      ext === "svg"
        ? "image/svg+xml"
        : ext === "png"
        ? "image/png"
        : ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : ext === "pdf"
        ? "application/pdf"
        : "application/octet-stream";
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
