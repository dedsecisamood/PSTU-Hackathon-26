import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { getT } from "@/i18n/server";
import { site } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.title, template: "%s · e-Report" },
    description: t.meta.description,
    applicationName: "e-Report",
    appleWebApp: { capable: true, title: "e-Report", statusBarStyle: "default" },
    openGraph: { title: t.meta.title, description: t.meta.description, siteName: "e-Report", type: "website" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getT();
  return (
    <html lang={lang} className={`${inter.variable} ${bengali.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
