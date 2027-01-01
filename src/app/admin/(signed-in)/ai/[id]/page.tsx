import { Lock } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { aiPlatforms } from "@/config/ai-platforms";
import { removePlatform } from "@/features/ai/actions";
import { findPlatform } from "@/features/ai/repository";
import { AddModelForm } from "@/features/ai/settings/add-model-form";
import { BillingChoice } from "@/features/ai/settings/billing-choice";
import { KeyForm } from "@/features/ai/settings/key-form";
import { ModelList } from "@/features/ai/settings/model-list";
import styles from "@/features/ai/settings/platform.module.css";
import { SampleLabel } from "@/features/ai/settings/sample-label";
import { Steps } from "@/features/ai/settings/steps";
import { TokenPieces } from "@/features/ai/settings/token-pieces";
import { TrickLabel } from "@/features/ai/settings/trick-label";
import { Photo } from "@/features/pictures/photo";
import { requireStaff } from "@/features/staff/session";
import { StaffTexts } from "@/features/staff/staff-texts";
import { SummaryFold } from "@/features/staff/summary-fold";
import { db } from "@/lib/db";

type PlatformPageProps = { params: Promise<{ id: string }> };

const loadPlatform = cache(async (id: string) => {
  await requireStaff("ai.manage");
  const platform = z.uuid().safeParse(id).success
    ? await findPlatform(db, id)
    : null;
  return platform ?? notFound();
});

export async function generateMetadata({ params }: PlatformPageProps): Promise<Metadata> {
  return { title: (await loadPlatform((await params).id)).name };
}

export default async function PlatformPage({ params }: PlatformPageProps) {
  const platform = await loadPlatform((await params).id);
  const { id, name, kind, baseUrl, keyLast4, billingOn, models } = platform;
  const staff = await getTranslations("staff");
  const t = await getTranslations("staff.platform");
  const isNew = models.length === 0;

  return (
    <StaffTexts of={["platform", "problems", "key"]}>
      <div data-night-page className={styles.platform}>
        {/* The label stays beside the models while one of them reads it. */}
        <div className={styles.test}>
          <section className={`night ${styles.top}`}>
            <Photo name="cocoa" crop="full" eager />
            <h1 data-long={name.length > 16}>{name}</h1>
            <p>{t("intro")}</p>
          </section>
          <div className={styles.lying}>
            <SampleLabel />
          </div>
          <div className={`day ${styles.models}`}>
            {isNew ? (
              <div className={styles.steps}>
                <Steps now="test" />
              </div>
            ) : (
              <section>
                <ModelList models={models} />
              </section>
            )}
            <section className={styles.add}>
              <div>
                <h2 className="text-heading">{t("add.title")}</h2>
                <p className="mt-3 max-w-md text-lg text-ink-soft">{t("add.hint")}</p>
              </div>
              <AddModelForm
                platformId={id}
                suggested={aiPlatforms[kind].suggestedModel}
                fill={isNew}
              />
            </section>
          </div>
        </div>

        <SummaryFold title={t("how.title")} now={t("how.now")} className={`night ${styles.how}`}>
          <TokenPieces />
          <TrickLabel />
        </SummaryFold>

        <div className={`day ${styles.end}`}>
          <section>
            <h2>{t("key.title")}</h2>
            <p className={styles.held}>
              <Lock aria-hidden strokeWidth={2.6} />
              {staff.rich("ai.keyEnding", {
                last4: keyLast4,
                b: (last4) => <b>{last4}</b>,
              })}
            </p>
            {baseUrl ? (
              <p className="mt-4 text-ink-soft wrap-anywhere">{baseUrl}</p>
            ) : null}
            {kind === "GOOGLE" ? (
              <BillingChoice platformId={id} billingOn={billingOn} />
            ) : null}
            <KeyForm platformId={id} />
          </section>
          <section>
            <h2>{t("remove.title")}</h2>
            <p className="mb-5">{t("remove.body")}</p>
            <ConfirmButton
              label={t("remove.button")}
              title={t("remove.confirmTitle", { name })}
              body={t("remove.body")}
              cancel={staff("cancel")}
              action={removePlatform.bind(null, id)}
            />
          </section>
        </div>
      </div>
    </StaffTexts>
  );
}
