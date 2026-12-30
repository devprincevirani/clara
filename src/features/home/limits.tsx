import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { officialSources } from "@/config/sources";

const limits = ["scores", "guess", "photos"] as const;

/** What a shopper wants to know before trusting us. */
export function Limits() {
  const t = useTranslations("home");

  return (
    <section className="day py-20 lg:py-32">
      <Container>
        <h2 className="sr-only">{t("limits.title")}</h2>
        <dl className="space-y-8 lg:space-y-4">
          {limits.map((id) => (
            <div
              key={id}
              className="grid items-end gap-x-[5vw] gap-y-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
            >
              <dt className="text-[clamp(2.5rem,6.4vw,6.5rem)] leading-[0.98] font-extrabold tracking-[-0.02em] [font-stretch:78%]">
                {t(`limits.${id}.title`)}
              </dt>
              <dd className="max-w-md text-lg text-ink-soft lg:pb-3">
                {t(`limits.${id}.body`)}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-20 grid gap-x-[5vw] gap-y-6 lg:mt-28 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <h2 className="text-heading">{t("sources.title")}</h2>
            <p className="mt-4 max-w-xl text-xl text-ink-soft">{t("sources.intro")}</p>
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
      </Container>
    </section>
  );
}
