import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getDoctorGrant, getPatientPhone } from "@/lib/session";
import { readFile } from "@/lib/storage";
import { logAccess } from "@/lib/audit";

/**
 * Streams a decrypted document. Allowed for:
 *  - the patient (any profile on the signed-in phone), or
 *  - a doctor holding a live share grant for that patient.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse("Not found", { status: 404 });
  const db = await getDb();
  const [row] = await db
    .select({ doc: schema.documents, phone: schema.patients.phone })
    .from(schema.documents)
    .innerJoin(schema.patients, eq(schema.documents.patientId, schema.patients.id))
    .where(and(eq(schema.documents.id, id), isNull(schema.patients.deletedAt)))
    .limit(1);
  if (!row || row.doc.status !== "active") return new NextResponse("Not found", { status: 404 });

  let viewer: "patient" | "doctor" | null = null;
  const phone = await getPatientPhone();
  if (phone && phone === row.phone) viewer = "patient";
  if (!viewer) {
    const grant = await getDoctorGrant();
    if (grant && grant.patientId === row.doc.patientId && grant.usedAt && grant.expiresAt > new Date()) viewer = "doctor";
    if (viewer === "doctor") {
      await logAccess({
        patientId: row.doc.patientId,
        actor: "doctor",
        actorLabel: grant!.viewerLabel,
        action: "view_document",
        documentId: row.doc.id,
      });
    }
  }
  if (!viewer) return new NextResponse("Not found", { status: 404 });

  if (viewer === "patient" && !row.doc.firstOpenedAt) {
    await db.update(schema.documents).set({ firstOpenedAt: new Date() }).where(eq(schema.documents.id, row.doc.id));
  }

  const data = await readFile(row.doc.storageKey);
  const download = new URL(req.url).searchParams.get("download") === "1";
  const ext = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[row.doc.mimeType] ?? "bin";
  const safeName = row.doc.title.replace(/[^\w\- ]+/g, "").trim().slice(0, 60) || "report";
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": row.doc.mimeType,
      "Content-Length": String(data.length),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
