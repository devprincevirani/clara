"use server";

import { getTranslations } from "next-intl/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { site } from "@/config/site";
import { requireStaff } from "@/features/staff/session";
import { AiPlatformKind, AiTask } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { keyVault } from "@/lib/key-vault";
import { isUniqueError } from "@/lib/prisma-errors";
import { readPublicUrl } from "@/lib/public-address";
import { loadPrompt } from "./prompt-in-use";
import { replaceKey } from "./replace-key";
import * as repository from "./repository";
import { connect, runTest } from "./server";

// Every action checks the role again: anybody can send a request to it.
const requireAdmin = () => requireStaff("ai.manage");

const task = AiTask.READ_LABEL;
const id = z.uuid();
const apiKey = z.string().trim().min(8).max(500).regex(/^[\x21-\x7e]+$/);
const modelName = z.string().trim().min(1).max(200).regex(/^[\w.:/@-]+$/);

export type PlatformFormState = {
  errors: { kind?: string; name?: string; address?: string; key?: string };
  /** What was typed, to fill the form again. Never contains the key. */
  values: { name: string; address: string };
} | null;

export async function addPlatform(
  _previous: PlatformFormState,
  form: FormData,
): Promise<PlatformFormState> {
  await requireAdmin();
  const t = await getTranslations("staff.newPlatform.errors");

  const text = (field: string) => String(form.get(field) ?? "").trim();
  const values = { name: text("platform-name"), address: text("base-url") };
  const kind = z.enum(AiPlatformKind).safeParse(form.get("kind"));
  const name = z.string().min(1).max(60).safeParse(values.name);
  const key = apiKey.safeParse(form.get("api-key"));
  const needsAddress = kind.data === "OPENAI_COMPATIBLE";
  const baseUrl = needsAddress ? readPublicUrl(values.address) : null;

  if (!kind.success || !name.success || !key.success || (needsAddress && !baseUrl)) {
    return {
      values,
      errors: {
        kind: kind.success ? undefined : t("kind"),
        name: name.success ? undefined : t("name"),
        address: needsAddress && !baseUrl ? t("address") : undefined,
        key: key.success ? undefined : t("key"),
      },
    };
  }

  let platformId: string;
  try {
    platformId = await repository.addPlatform(db, keyVault, {
      kind: kind.data,
      name: name.data,
      key: key.data,
      baseUrl,
    });
  } catch (error) {
    if (!isUniqueError(error)) throw error;
    return { values, errors: { name: t("nameTaken") } };
  }
  redirect(site.links.aiPlatform(platformId));
}

export async function setBilling(platformId: string, billingOn: boolean) {
  await requireAdmin();
  await repository.setBilling(db, id.parse(platformId), z.boolean().parse(billingOn));
  refresh();
}

export async function removePlatform(platformId: string) {
  await requireAdmin();
  await repository.removePlatform(db, id.parse(platformId));
  redirect(site.links.aiSettings);
}

export type KeyFormState = { error: string } | { saved: string } | null;

export async function changeKey(
  platformId: string,
  _previous: KeyFormState,
  form: FormData,
): Promise<KeyFormState> {
  await requireAdmin();
  const t = await getTranslations("staff");

  const key = apiKey.safeParse(form.get("api-key"));
  if (!key.success) return { error: t("newPlatform.errors.key") };

  const failure = await replaceKey(
    db,
    keyVault,
    id.parse(platformId),
    key.data,
    runTest,
  );
  if (failure) {
    const reason = t(`problems.${failure.problem}`);
    return {
      error: `${t("platform.key.failed", { model: failure.modelId })} ${reason}`,
    };
  }
  refresh();
  return { saved: t("platform.key.saved") };
}

async function testAndSave(platformId: string, modelRowId: string, name: string) {
  const [connection, prompt] = await Promise.all([connect(platformId), loadPrompt(db)]);
  if (!connection) return;
  const result = await runTest(connection, name, prompt.text);
  await repository.saveTest(db, modelRowId, result, prompt.id);
}

export type ModelFormState = { error: string; value: string } | null;

export async function addModel(
  platformId: string,
  _previous: ModelFormState,
  form: FormData,
): Promise<ModelFormState> {
  await requireAdmin();
  const name = modelName.safeParse(form.get("model"));
  if (!name.success) {
    const t = await getTranslations("staff.platform.add");
    return { error: t("error"), value: String(form.get("model") ?? "") };
  }
  const platform = id.parse(platformId);
  const model = await repository.addModel(db, platform, name.data);
  await testAndSave(platform, model.id, name.data);
  await repository.startUsingFirst(db, task, model.id);
  refresh();
  return null;
}

export async function testAgain(modelRowId: string) {
  await requireAdmin();
  const model = await db.aiModel.findUnique({ where: { id: id.parse(modelRowId) } });
  if (model) await testAndSave(model.platformId, model.id, model.modelId);
  refresh();
}

export async function removeModel(modelRowId: string) {
  await requireAdmin();
  await repository.removeModel(db, id.parse(modelRowId));
  refresh();
}

export async function startUsing(modelRowId: string) {
  await requireAdmin();
  await repository.startUsing(db, task, id.parse(modelRowId));
  refresh();
}

export async function stopUsing(modelRowId: string) {
  await requireAdmin();
  await repository.stopUsing(db, task, id.parse(modelRowId));
  refresh();
}

export async function makeMain(modelRowId: string) {
  await requireAdmin();
  await repository.makeMain(db, task, id.parse(modelRowId));
  refresh();
}
