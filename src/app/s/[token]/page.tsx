import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getT } from "@/i18n/server";
import { resolveShareLink } from "@/lib/share-links";
import { logAccess } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { requestFingerprint } from "@/lib/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { LogoMark } from "@/components/Logo";
import { LangToggle } from "@/components/LangToggle";
import { Badge, Icon, buttonClass } from "@/components/ui";

export const metadata = { title: "Shared report", robots: { index: false, follow: false } };

export default async function SharedReport({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { t, lang } = await getT();
  const sh = t.shared;
  const { ip } = await requestFingerprint();
  const allowed = !ip || (await rateLimit(`link:${ip}`, 60, 3600));
  const row = allowed ? await resolveShareLink(token) : null;

  const shell = (body: React.ReactNode) => (
    <div className="min-h-dvh bg-panel">
      <header className="mx-auto flex h-14 max-w-[860px] items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <LogoMark size={26} /> e-Report
        </Link>
        <LangToggle />
      </header>
      <main className="mx-auto max-w-[860px] px-5 pb-16">{body}</main>
    </div>
  );

  if (!row) {
    return shell(
      <div className="card mt-6 p-8 text-center">
        <Icon name="link" className="mx-auto size-10 text-muted" />
        <h1 className="mt-4 text-[22px] font-semibold">{sh.expired}</h1>
        <p className="mt-2 text-ink-2">{sh.expiredBody}</p>
      </div>,
    );
  }

  const { link, doc, patient, lab } = row;
  const db = await getDb();
  await db
    .update(schema.shareLinks)
    .set({ views: sql`${schema.shareLinks.views} + 1` })
    .where(eq(schema.shareLinks.id, link.id));
  await logAccess({ patientId: patient.id, actor: "link", action: "view_shared_link", documentId: doc.id });
  const src = `/s/${token}/file`;

  return shell(
    <div className="space-y-4 pt-2">
      <header className="card p-5">
        <Badge tone="brand">{t.app.kinds[doc.kind]}</Badge>
        <h1 className="h-display mt-2 text-[26px] leading-tight">{doc.title}</h1>
        <p className="mt-1 text-[15px] text-ink-2">
          {patient.fullName} · {formatDate(doc.reportDate, lang)}
          {lab && ` · ${lab}`}
        </p>
        <p className="mt-2 text-[13.5px] text-muted">
          {sh.sharedBy} {patient.fullName} {sh.via}. {sh.until} {formatDateTime(link.expiresAt, lang)}.
        </p>
      </header>
      <div className="card overflow-hidden">
        {doc.mimeType === "application/pdf" ? (
          <object data={src} type="application/pdf" className="block h-[75vh] w-full">
            <div className="p-6 text-center">
              <a href={src} className={buttonClass("primary")}>
                {sh.open}
              </a>
            </div>
          </object>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={doc.title} className="block w-full" />
        )}
      </div>
      <div className="flex items-center justify-between px-1">
        <p className="text-[13.5px] text-muted">{sh.noAdvice}</p>
        <a href={src} target="_blank" className="text-[14px] text-brand">
          {sh.open}
        </a>
      </div>
    </div>,
  );
}
