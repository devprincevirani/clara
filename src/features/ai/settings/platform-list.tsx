import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { PlatformView } from "../repository";

function PlatformRow({ id, name, keyLast4, models }: PlatformView) {
  const t = useTranslations("staff.ai");
  const reading = models.filter(({ routes }) => routes.length > 0).length;

  return (
    <li className="border-t-2 border-ink last:border-b-2">
      <Link
        href={site.links.aiPlatform(id)}
        className="group grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-[3vw] gap-y-1.5 px-gutter py-6 text-lg transition-colors hover:bg-ink hover:text-paper focus-visible:-outline-offset-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_2.5rem] lg:py-8"
      >
        <span className="text-[clamp(2.375rem,4.6vw,4.5rem)] font-extrabold leading-none tracking-tight wrap-anywhere [font-stretch:78%]">
          {name}
        </span>
        <span className="max-lg:col-start-1">
          {t.rich("keyEnding", {
            last4: keyLast4,
            b: (chunks) => <strong className="text-[1.375rem]">{chunks}</strong>,
          })}
        </span>
        <span className="max-lg:col-start-1">
          {t("platforms.models", { count: models.length })}
        </span>
        <span className="max-lg:col-start-1">
          {t("platforms.reading", { count: reading })}
        </span>
        <ArrowRight
          aria-hidden
          strokeWidth={2.4}
          className="size-10 transition-transform duration-200 group-hover:translate-x-2 max-lg:col-start-2 max-lg:row-span-4 max-lg:row-start-1"
        />
      </Link>
    </li>
  );
}

/** Every platform with its own row. The names are the largest thing here. */
export function PlatformList({ platforms }: { platforms: PlatformView[] }) {
  const t = useTranslations("staff.ai.platforms");

  return (
    <section className="day flex-1 pb-[clamp(3.5rem,11vh,8rem)] pt-[clamp(3rem,9vh,6rem)]">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 px-gutter pb-8">
        <div>
          <h2 className="text-title max-sm:text-[2.875rem]">{t("title")}</h2>
          <p className="mt-3 text-lg text-ink-soft">
            {platforms.length > 0 ? t("intro") : t("empty")}
          </p>
        </div>
        <Button asChild size="large" className="max-sm:w-full">
          <Link href={site.links.aiNew}>{t("add")}</Link>
        </Button>
      </div>
      {platforms.length > 0 ? (
        <ul>
          {platforms.map((platform) => (
            <PlatformRow key={platform.id} {...platform} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
