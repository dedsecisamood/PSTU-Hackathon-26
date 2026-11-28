import { NextResponse } from "next/server";
import { resolveShareLink } from "@/lib/share-links";
import { readFile } from "@/lib/storage";

/** The file behind a share link. Same checks as the page; the page logs the view. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await resolveShareLink(token);
  if (!row) return new NextResponse("This link no longer works.", { status: 404 });
  const data = await readFile(row.doc.storageKey);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": row.doc.mimeType,
      "Content-Length": String(data.length),
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
