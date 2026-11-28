import { redirect } from "next/navigation";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { getPatientPhone, profilesForPhone } from "@/lib/session";
import { chooseProfile } from "@/app/actions/auth";
import { site } from "@/lib/site";
import { Icon } from "@/components/ui";
import { ProfileForm } from "./ProfileForm";

export const metadata = { title: "Choose profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const phone = await getPatientPhone();
  if (!phone) redirect("/login");
  const { t } = await getT();
  const profiles = await profilesForPhone(phone);
  const wantsNew = (await searchParams).new === "1";

  if (profiles.length === 0 || (wantsNew && profiles.length < site.maxProfilesPerPhone)) {
    return (
      <div className="card p-7 sm:p-9">
        <h1 className="h-display text-[28px]">{profiles.length === 0 ? t.login.newTitle : t.login.newTitleOther}</h1>
        <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{t.login.newSub}</p>
        <ProfileForm t={t.login} required={t.common.required} />
        {profiles.length > 0 && (
          <Link href="/login/profile" className="mt-5 block text-center text-[15px] text-muted hover:text-ink">
            {t.common.back}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="card p-7 sm:p-9">
      <h1 className="h-display text-[28px]">{t.login.whoTitle}</h1>
      <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{t.login.whoSub}</p>
      <div className="mt-7 space-y-2.5">
        {profiles.map((p) => (
          <form key={p.id} action={chooseProfile}>
            <input type="hidden" name="patientId" value={p.id} />
            <button className="flex w-full items-center gap-4 rounded-2xl bg-panel px-4 py-4 text-left transition hover:bg-hair">
              <span className="flex size-11 items-center justify-center rounded-full bg-brand text-[18px] font-semibold text-white">
                {p.fullName.trim()[0]?.toUpperCase()}
              </span>
              <span className="flex-1">
                <span className="block text-[17px] font-semibold">{p.fullName}</span>
                <span className="block font-mono text-[13px] text-muted">{p.publicId}</span>
              </span>
              <Icon name="chevron" className="size-5 text-muted" />
            </button>
          </form>
        ))}
        {profiles.length < site.maxProfilesPerPhone && (
          <Link
            href="/login/profile?new=1"
            className="flex items-center gap-4 rounded-2xl border border-dashed border-line px-4 py-4 text-brand transition hover:bg-brand-50"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-brand-50">
              <Icon name="plus" />
            </span>
            <span>
              <span className="block text-[17px] font-semibold">{t.login.addPerson}</span>
              <span className="block text-[13px] text-muted">{t.login.addPersonNote}</span>
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
