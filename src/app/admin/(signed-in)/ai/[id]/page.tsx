import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { aiPlatforms } from "@/config/ai-platforms";
import { site } from "@/config/site";
import { removePlatform } from "@/features/ai/actions";
import { findPlatform } from "@/features/ai/repository";
import { AddModelForm } from "@/features/ai/settings/add-model-form";
import { KeyForm } from "@/features/ai/settings/key-form";
import { ModelCard } from "@/features/ai/settings/model-card";
import { Screen } from "@/features/ai/settings/screen";
import { Section } from "@/features/ai/settings/section";
import { requireStaff } from "@/features/staff/session";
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
  const { id, name, kind, baseUrl, keyLast4, models } = platform;
  const staff = await getTranslations("staff");
  const t = await getTranslations("staff.platform");

  return (
    <Screen
      title={name}
      back={{ href: site.links.aiSettings, label: staff("ai.title") }}
    >
      <Section title={t("models.title")} intro={t("tokensHelp")}>
        {models.length > 0 ? (
          <ul className="divide-y divide-line border-y border-line">
            {models.map((model) => (
              <ModelCard key={model.id} model={model} />
            ))}
          </ul>
        ) : (
          <p>{t("models.empty")}</p>
        )}
      </Section>

      <Section title={t("add.title")} intro={t("add.first")}>
        <AddModelForm
          platformId={id}
          suggested={aiPlatforms[kind].suggestedModel}
          fill={models.length === 0}
        />
      </Section>

      <Section title={t("key.title")}>
        <p>{staff("ai.keyEnding", { last4: keyLast4 })}</p>
        {baseUrl ? <p className="text-ink-soft">{baseUrl}</p> : null}
        {kind === "GOOGLE" ? (
          <p className="mt-2 max-w-prose text-ink-soft">{t("googleFree")}</p>
        ) : null}
        <KeyForm platformId={id} />
      </Section>

      <Section title={t("remove.title")} intro={t("remove.body")}>
        <ConfirmButton
          label={t("remove.button")}
          title={t("remove.confirmTitle", { name })}
          body={t("remove.body")}
          cancel={staff("cancel")}
          action={removePlatform.bind(null, id)}
        />
      </Section>
    </Screen>
  );
}
