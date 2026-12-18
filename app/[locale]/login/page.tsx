import { redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/lib/auth";
import LoginCard from "./login-card";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (await getSessionUser()) redirect({ href: "/orders", locale });
  return <LoginCard />;
}
