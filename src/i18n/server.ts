import "server-only";
import { cookies } from "next/headers";
import { en, bn, type Dict } from "./dict";

export type Lang = "en" | "bn";
export const LANG_COOKIE = "lang";

export async function getLang(): Promise<Lang> {
  const jar = await cookies();
  return jar.get(LANG_COOKIE)?.value === "bn" ? "bn" : "en";
}

export async function getT(): Promise<{ t: Dict; lang: Lang }> {
  const lang = await getLang();
  return { t: lang === "bn" ? bn : en, lang };
}
