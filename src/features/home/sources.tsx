import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { officialSources } from "@/config/sources";

/** The official documents behind our records. */
export function Sources({ withIntro = false }: { withIntro?: boolean }) {
  const t = useTranslations("home.sources");

  return (
    <div className="grid gap-x-[5vw] gap-y-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div>
        <h2 className="text-heading">{t("title")}</h2>
        {withIntro ? (
          <p className="mt-4 max-w-xl text-xl text-ink-soft">{t("intro")}</p>
        ) : null}
      </div>
      <ul className="space-y-5">
        {officialSources.map(({ publisher, title, url }) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-touch items-center gap-2 text-xl font-bold text-action underline underline-offset-4"
            >
              {publisher}
              <ExternalLink aria-hidden className="size-5 shrink-0" />
            </a>
            <p className="text-ink-soft">{title}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
