import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ViewTransition } from "react";
import { Main } from "@/components/layout/document";
import { site } from "@/config/site";
import { Croissant } from "@/features/pictures/croissant";
import styles from "@/features/staff/entrance.module.css";
import { LoginForm } from "@/features/staff/login-form";
import { getStaff } from "@/features/staff/session";
import { StaffHeader } from "@/features/staff/staff-header";
import { StaffTexts } from "@/features/staff/staff-texts";
import { env } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.login");
  return { title: t("title") };
}

export default async function LoginPage() {
  if (await getStaff()) redirect(site.links.staff);
  const t = await getTranslations("staff.login");

  return (
    <StaffTexts of={["login", "password"]} withPictures>
      <StaffHeader className="night relative z-10 w-fit bg-transparent" />
      <Main>
        <div className={styles.login}>
          <ViewTransition name="staff-photo" share="photo" default="none">
            <div className={styles.oven}>
              <div className={styles.croissant}>
                <Croissant />
              </div>
            </div>
          </ViewTransition>
          <div className={styles.loginSide}>
            <h1 className={styles.title}>{t("title")}</h1>
            <p className="mb-9 mt-4 text-[1.1875rem] text-ink-soft">{t("body")}</p>
            <LoginForm mainAddress={env.APP_URL} />
            {env.SIGN_UP_CODE ? (
              <p className="mt-5">
                <Link
                  href={site.links.staffSignUp}
                  className="inline-flex min-h-touch items-center font-bold text-action underline underline-offset-4"
                >
                  {t("signUp")}
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      </Main>
    </StaffTexts>
  );
}
