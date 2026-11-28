import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requireLabStaff } from "@/lib/session";
import { Badge } from "@/components/ui";
import { setStaffActive } from "@/app/actions/lab";
import { AddStaffForm } from "./AddStaffForm";

export default async function StaffPage() {
  const { t } = await getT();
  const { staff: me, institution } = await requireLabStaff();
  if (me.role !== "manager") redirect("/lab");
  const db = await getDb();
  const people = await db
    .select()
    .from(schema.staff)
    .where(eq(schema.staff.institutionId, institution.id))
    .orderBy(asc(schema.staff.createdAt));
  return (
    <div className="mx-auto max-w-[640px] space-y-6">
      <h1 className="h-display text-[28px]">{t.lab.staffTitle}</h1>
      <ul className="card divide-y divide-hair overflow-hidden">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-3.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[16px] font-semibold">{p.name}</span>
              <span className="block truncate text-[13.5px] text-muted">{p.email}</span>
            </span>
            <Badge tone={p.role === "manager" ? "brand" : "muted"}>{p.role}</Badge>
            {p.id !== me.id && (
              <form action={setStaffActive}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="active" value={p.active ? "0" : "1"} />
                <button className={`rounded-full px-3 py-1 text-[13px] font-medium ${p.active ? "text-heart hover:bg-heart-50" : "text-ok hover:bg-ok-50"}`}>
                  {p.active ? "Disable" : "Enable"}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <AddStaffForm t={t.lab} />
    </div>
  );
}
