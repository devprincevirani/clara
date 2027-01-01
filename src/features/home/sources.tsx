import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { Fold } from "@/components/ui/fold";
import { officialSources } from "@/config/sources";

const columns = "grid gap-x-[5vw] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]";

function List() {
  return (
    <ul className="mt-5 space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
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
  );
}

/** The official documents behind our records. */
export function Sources() {
  const t = useTranslations("home.sources");
  return (
    <div className={columns}>
      <h2 className="text-heading">{t("title")}</h2>
      <List />
    </div>
  );
}

/** The same on the home page: how we use them, and on a phone one tap away. */
export function FoldedSources() {
  const t = useTranslations("home.sources");
  return (
    <Fold title={t("title")} className={`${columns} lg:grid-rows-[auto_1fr]`}>
      <p className="mt-4 max-w-xl text-lg text-ink-soft lg:text-xl">{t("intro")}</p>
      <List />
    </Fold>
  );
}
