import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Main } from "@/components/layout/document";
import { PageIntro } from "@/components/layout/page-intro";
import { site } from "@/config/site";
import { LoginForm } from "@/features/staff/login-form";
import { getStaff } from "@/features/staff/session";
import { StaffHeader } from "@/features/staff/staff-header";
import { env } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.login");
  return { title: t("title") };
}

export default async function LoginPage() {
  if (await getStaff()) redirect(site.links.staff);
  const t = await getTranslations("staff.login");

  return (
    <>
      <StaffHeader />
      <Main>
        <PageIntro title={t("title")} body={t("body")}>
          <LoginForm />
          {env.SIGN_UP_CODE ? (
            <Link
              href={site.links.staffSignUp}
              className="mt-6 inline-flex min-h-touch items-center font-semibold text-action underline underline-offset-4"
            >
              {t("signUp")}
            </Link>
          ) : null}
        </PageIntro>
      </Main>
    </>
  );
}
