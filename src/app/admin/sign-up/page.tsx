import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Main } from "@/components/layout/document";
import { PageIntro } from "@/components/layout/page-intro";
import { site } from "@/config/site";
import { SignUpForm } from "@/features/staff/sign-up-form";
import { StaffHeader } from "@/features/staff/staff-header";
import { env } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.signUp");
  return { title: t("title") };
}

export default async function SignUpPage() {
  // Read .env for each visit, not once while the app is built.
  await connection();
  if (!env.SIGN_UP_CODE) redirect(site.links.staffLogin);
  const t = await getTranslations("staff.signUp");

  return (
    <>
      <StaffHeader />
      <Main>
        <PageIntro title={t("title")} body={t("body")}>
          <SignUpForm />
        </PageIntro>
      </Main>
    </>
  );
}
