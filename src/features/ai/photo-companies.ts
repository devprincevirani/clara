import "server-only";
import { cache } from "react";
import { aiPlatforms, knownHosts } from "@/config/ai-platforms";
import type { AiPlatformKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { listRoute } from "./repository";

/** A company that may get a shopper's photo. */
export type PhotoCompany = {
  name: string;
  /** It may use the photos to improve its own products. */
  learns: boolean;
  /** Its own page about the data it gets, when we know one. */
  dataPage?: string;
};

/** Google's rule: a key without billing pays with what you send. */
export const learnsFromPhotos = (platform: { kind: AiPlatformKind; billingOn: boolean }) =>
  platform.kind === "GOOGLE" && !platform.billingOn;

/**
 * The companies behind the models in use. Empty when no model is in use. The
 * admin's own name for a platform stays private.
 */
export const photoCompanies = cache(async (): Promise<PhotoCompany[]> => {
  const companies = new Map<string, PhotoCompany>();
  for (const { model } of await listRoute(db, "READ_LABEL")) {
    const { platform } = model;
    const host = platform.baseUrl && new URL(platform.baseUrl).hostname;
    const { name, dataPage } = host
      ? (knownHosts[host] ?? { name: host })
      : aiPlatforms[platform.kind];
    const learns = learnsFromPhotos(platform) || (companies.get(name)?.learns ?? false);
    companies.set(name, { name, dataPage, learns });
  }
  return [...companies.values()];
});
