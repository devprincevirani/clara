import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { photoCompanies } from "@/features/ai/photo-companies";
import { listPrompts, loadOwnPrompt } from "@/features/ai/prompt-repository";
import { PromptDesk } from "@/features/ai/settings/prompt/prompt-desk";
import { requireStaff } from "@/features/staff/session";
import { StaffTexts } from "@/features/staff/staff-texts";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.prompt");
  return { title: t("title") };
}

export default async function PromptPage() {
  await requireStaff("ai.manage");
  const [versions, own, readers] = await Promise.all([
    listPrompts(db),
    loadOwnPrompt(db),
    photoCompanies(),
  ]);

  return (
    <StaffTexts of={["prompt", "problems", "sample"]}>
      <PromptDesk versions={versions} own={own} readers={readers} />
    </StaffTexts>
  );
}
