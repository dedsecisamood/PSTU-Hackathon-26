import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-panel px-6 text-center">
      <LogoMark size={56} />
      <h1 className="h-display mt-6 text-[30px]">This page isn&apos;t here.</h1>
      <p className="mt-2 text-[17px] text-ink-2">The link may be old, or the card may have been replaced.</p>
      <Link href="/" className={buttonClass("primary", "md", "mt-8")}>
        Go to e-Report
      </Link>
    </div>
  );
}
