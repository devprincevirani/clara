import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { site } from "@/config/site";
import type { PlatformView } from "../repository";

function PlatformRow({ id, name, keyLast4, models }: PlatformView) {
  const t = useTranslations("staff.ai");
  const reading = models.filter(({ routes }) => routes.length > 0).length;

  return (
    <li className="border-t-2 border-ink last:border-b-2">
      <Link
        href={site.links.aiPlatform(id)}
        className="group grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-[3vw] gap-y-0.5 px-gutter py-4.5 text-lg transition-colors hover:bg-ink hover:text-paper focus-visible:-outline-offset-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_2.5rem] lg:py-8"
      >
        <span className="mb-1 text-[clamp(1.875rem,4.6vw,4.5rem)] font-extrabold leading-none tracking-tight wrap-anywhere [font-stretch:78%]">
          {name}
        </span>
        <span className="max-lg:col-start-1">
          {t.rich("keyEnding", {
            last4: keyLast4,
            b: (chunks) => <strong className="text-[1.375rem]">{chunks}</strong>,
          })}
        </span>
        {/* In one line on a phone, and in two columns where there is room. */}
        <span className="max-lg:col-start-1 max-lg:flex max-lg:flex-wrap max-lg:gap-x-4 lg:contents">
          <span>{t("platforms.models", { count: models.length })}</span>
          <span>{t("platforms.reading", { count: reading })}</span>
        </span>
        <ArrowRight
          aria-hidden
          strokeWidth={2.4}
          className="size-10 transition-transform duration-200 group-hover:translate-x-2 max-lg:col-start-2 max-lg:row-span-3 max-lg:row-start-1"
        />
      </Link>
    </li>
  );
}

/** Every platform with its own row. The names are the largest thing here. */
export function PlatformList({ platforms }: { platforms: PlatformView[] }) {
  const t = useTranslations("staff.ai.platforms");

  return (
    <section className="day flex-1 pb-[clamp(2.5rem,7vh,6rem)] pt-[clamp(1.75rem,7vh,5rem)]">
      <div className="px-gutter pb-5 lg:pb-8">
        <h2 className="text-title max-sm:text-[2.25rem]">{t("title")}</h2>
        <p className="mt-2 text-lg text-ink-soft">
          {platforms.length > 0 ? t("intro") : t("empty")}
        </p>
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
