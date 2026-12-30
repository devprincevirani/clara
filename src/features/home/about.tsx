import { ExternalLink, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { Tag } from "@/components/ui/tag";
import { officialSources } from "@/config/sources";

/** Small copies of the real screens. The text beside them says the same. */
function Picture({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden
      className="flex h-52 items-center justify-center overflow-hidden rounded-panel bg-tint p-6"
    >
      {children}
    </div>
  );
}

const corner = "absolute size-7 border-action";

function PhotoPicture() {
  return (
    <Picture>
      <div className="relative p-5">
        <span className={`${corner} top-0 left-0 rounded-tl-lg border-t-4 border-l-4`} />
        <span className={`${corner} top-0 right-0 rounded-tr-lg border-t-4 border-r-4`} />
        <span
          className={`${corner} bottom-0 left-0 rounded-bl-lg border-b-4 border-l-4`}
        />
        <span
          className={`${corner} right-0 bottom-0 rounded-br-lg border-r-4 border-b-4`}
        />
        <div className="w-44 -rotate-2 overflow-hidden rounded-lg border-2 border-ink bg-paper">
          <div className="h-5 bg-ink" />
          <div className="space-y-2 p-3">
            {["w-full", "w-11/12", "w-full", "w-2/3"].map((width, index) => (
              <div key={index} className={`h-1.5 rounded-full bg-control/60 ${width}`} />
            ))}
          </div>
        </div>
      </div>
    </Picture>
  );
}

function ComparePicture() {
  const t = useTranslations("home.steps.compare");
  const check = useTranslations("check");
  return (
    <Picture>
      <div className="w-full max-w-64 space-y-2">
        <p className="rounded-control border border-control bg-paper px-3 py-2">
          {t("clear")}
        </p>
        <p className="rounded-control border-2 border-notice-line bg-notice px-3 py-2">
          {t("unclear")}
        </p>
        <p className="flex items-center gap-2 text-base font-semibold text-notice-ink">
          <TriangleAlert className="size-5 shrink-0" />
          {check("unclearShort")}
        </p>
      </div>
    </Picture>
  );
}

function ReadPicture() {
  const t = useTranslations("home.steps.read");
  const tags = useTranslations("result.tags");
  return (
    <Picture>
      <div className="w-full max-w-64 rounded-control border border-line bg-paper p-4 shadow-panel">
        <p className="text-lg font-bold">{t("name")}</p>
        <p className="mt-1.5 flex flex-wrap gap-1.5">
          <Tag tone="notice">{tags("allergen")}</Tag>
          <Tag>{tags("additive")}</Tag>
        </p>
        <div className="mt-3 h-1.5 rounded-full bg-control/50" />
        <div className="mt-2 h-1.5 w-3/4 rounded-full bg-control/50" />
      </div>
    </Picture>
  );
}

const steps = [
  { id: "photo", picture: <PhotoPicture /> },
  { id: "compare", picture: <ComparePicture /> },
  { id: "read", picture: <ReadPicture /> },
] as const;

const promises = ["scores", "guess", "photos"] as const;

/** What a shopper wants to know before trusting us. */
export function About() {
  const t = useTranslations("home");

  return (
    <>
      <section>
        <Container className="py-16 sm:py-24">
          <h2 className="text-title font-bold">{t("steps.title")}</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.map(({ id, picture }) => (
              <li key={id}>
                {picture}
                <h3 className="mt-5 text-xl font-bold">{t(`steps.${id}.title`)}</h3>
                <p className="mt-1.5 text-ink-soft">{t(`steps.${id}.body`)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
      <section className="bg-action-strong text-on-action">
        <Container className="grid gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <h2 className="text-title font-bold">{t("limits.title")}</h2>
          <dl className="divide-y divide-on-action/25">
            {promises.map((id) => (
              <div key={id} className="py-5 first:pt-0 last:pb-0">
                <dt className="text-2xl font-bold">{t(`limits.${id}.title`)}</dt>
                <dd className="mt-1 text-lg">{t(`limits.${id}.body`)}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>
      <section>
        <Container className="py-16 sm:py-24">
          <h2 className="text-title font-bold">{t("sources.title")}</h2>
          <p className="mt-4 max-w-prose text-xl text-ink-soft">{t("sources.intro")}</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {officialSources.map(({ publisher, title, url }) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex h-full flex-col rounded-panel border border-line p-5 transition hover:border-action hover:shadow-panel sm:p-6"
                >
                  <span className="flex items-start justify-between gap-4 text-xl font-bold text-action">
                    <span className="group-hover:underline group-hover:underline-offset-4">
                      {publisher}
                    </span>
                    <ExternalLink aria-hidden className="mt-1 size-5 shrink-0" />
                  </span>
                  <span className="mt-2 text-ink-soft">{title}</span>
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
