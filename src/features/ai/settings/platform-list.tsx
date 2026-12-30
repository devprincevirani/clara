import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { PlatformView } from "../repository";
import { Section } from "./section";

export function PlatformList({ platforms }: { platforms: PlatformView[] }) {
  const t = useTranslations("staff.ai");

  return (
    <Section title={t("platforms.title")}>
      {platforms.length === 0 ? (
        <p className="text-ink-soft">{t("platforms.empty")}</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {platforms.map(({ id, name, keyLast4, models }) => (
            <li key={id}>
              <Link
                href={site.links.aiPlatform(id)}
                className="flex min-h-14 items-center gap-4 py-3 transition-colors hover:bg-surface"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-action">{name}</span>
                  <span className="block text-base text-ink-soft">
                    {t("keyEnding", { last4: keyLast4 })},{" "}
                    {t("platforms.models", { count: models.length })}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-control" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Button asChild className="mt-6">
        <Link href={site.links.aiNew}>{t("platforms.add")}</Link>
      </Button>
    </Section>
  );
}
