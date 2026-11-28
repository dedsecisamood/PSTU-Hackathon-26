import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export type Series = {
  key: string;
  label: string;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  points: {
    id: string;
    documentId: string;
    date: string;
    value: number;
    source: string | null; // lab name, or null if the patient added it
    enteredBy: "lab" | "patient";
  }[];
};

/**
 * All results for a patient, grouped by test and unit (a value in mmol/L and one
 * in mg/dL are never drawn on the same line). Only documents still active count.
 * The shaded range comes from the most recent result that has one.
 */
export async function loadSeries(patientId: string): Promise<Series[]> {
  const db = await getDb();
  const rows = await db
    .select({ r: schema.results, status: schema.documents.status, lab: schema.institutions.name })
    .from(schema.results)
    .innerJoin(schema.documents, eq(schema.results.documentId, schema.documents.id))
    .leftJoin(schema.institutions, eq(schema.documents.institutionId, schema.institutions.id))
    .where(eq(schema.results.patientId, patientId))
    .orderBy(asc(schema.results.takenOn), asc(schema.results.createdAt));

  const map = new Map<string, Series>();
  for (const { r, status, lab } of rows) {
    if (status !== "active") continue;
    const key = `${r.analyte}|${r.unit.toLowerCase()}`;
    let s = map.get(key);
    if (!s) {
      s = { key, label: r.label, unit: r.unit, refLow: null, refHigh: null, points: [] };
      map.set(key, s);
    }
    if (r.refLow !== null || r.refHigh !== null) {
      s.refLow = r.refLow;
      s.refHigh = r.refHigh;
    }
    s.points.push({
      id: r.id,
      documentId: r.documentId,
      date: r.takenOn,
      value: r.value,
      source: r.enteredBy === "lab" ? lab : null,
      enteredBy: r.enteredBy,
    });
  }
  return [...map.values()].sort((a, b) => b.points[b.points.length - 1].date.localeCompare(a.points[a.points.length - 1].date));
}
