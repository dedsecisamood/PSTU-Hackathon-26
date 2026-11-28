import { setLanguage } from "@/app/actions/lang";
import { getT } from "@/i18n/server";

export async function LangToggle({ className = "" }: { className?: string }) {
  const { t, lang } = await getT();
  return (
    <form action={setLanguage} className={className}>
      <input type="hidden" name="lang" value={lang === "bn" ? "en" : "bn"} />
      <button
        type="submit"
        className="rounded-full px-2.5 py-1.5 text-[14px] font-medium text-ink-2 transition hover:bg-panel"
        aria-label={lang === "bn" ? "Switch to English" : "বাংলায় দেখুন"}
      >
        {t.nav.language}
      </button>
    </form>
  );
}
