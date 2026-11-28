import { redirect } from "next/navigation";
import { getT } from "@/i18n/server";
import { getPatientPhone } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getPatientPhone()) redirect("/app");
  const { t } = await getT();
  return <LoginForm t={t.login} />;
}
