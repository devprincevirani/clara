import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Main } from "@/components/layout/document";
import { site } from "@/config/site";
import styles from "@/features/staff/entrance.module.css";
import { SignUpForm } from "@/features/staff/sign-up-form";
import { StaffHeader } from "@/features/staff/staff-header";
import { staffLinkStyles } from "@/features/staff/staff-link-styles";
import { StaffTexts } from "@/features/staff/staff-texts";
import { env } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.signUp");
  return { title: t("title") };
}

export default async function SignUpPage() {
  // Read .env for each visit, not once while the app is built.
  await connection();
  if (!env.SIGN_UP_CODE) redirect(site.links.staffLogin);
  const t = await getTranslations("staff");

  return (
    <StaffTexts of={["signUp", "password"]}>
      <StaffHeader className={styles.signUpHeader}>
        <Link href={site.links.staffLogin} className={staffLinkStyles}>
          {t("login.submit")}
        </Link>
      </StaffHeader>
      <Main>
        <SignUpForm>
          <h1 className={styles.title}>{t("signUp.title")}</h1>
          <p className="mt-3 text-lg text-ink-soft">{t("signUp.body")}</p>
        </SignUpForm>
      </Main>
    </StaffTexts>
  );
}
