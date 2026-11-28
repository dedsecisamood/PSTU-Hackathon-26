"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getPatientPhone } from "@/lib/session";

export async function setLanguage(formData: FormData) {
  const lang = formData.get("lang") === "bn" ? "bn" : "en";
  const jar = await cookies();
  jar.set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });

  // Signed-in patients also get SMS in the language they choose.
  const phone = await getPatientPhone();
  const patientId = jar.get("er_profile")?.value;
  if (phone && patientId) {
    const db = await getDb();
    await db
      .update(schema.patients)
      .set({ language: lang })
      .where(and(eq(schema.patients.id, patientId), eq(schema.patients.phone, phone)));
  }
  revalidatePath("/", "layout");
}
