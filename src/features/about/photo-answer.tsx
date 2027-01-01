import { ExternalLink } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { strong } from "@/components/ui/strong";
import type { PhotoCompany } from "@/features/ai/photo-companies";

/** What happens to a photo, with the companies that read photos today. */
export function PhotoAnswer({ companies }: { companies: PhotoCompany[] }) {
  const t = useTranslations("privacy.photo");
  const details = useTranslations("details");
  const format = useFormatter();
  const list = (some: PhotoCompany[]) =>
    format.list(
      some.map(({ name }) => name),
      { type: "disjunction" },
    );
  const learning = companies.filter(({ learns }) => learns);

  return (
    <>
      <p>
        {companies.length > 0
          ? t.rich("sent", { ...strong, names: list(companies) })
          : t("none")}
      </p>
      <p>{t.rich("kept", strong)}</p>
      {learning.length > 0 ? (
        <p>{t.rich("learns", { ...strong, names: list(learning) })}</p>
      ) : null}
      {companies.map(({ name, dataPage }) =>
        dataPage ? (
          <p key={name}>
            <a
              href={dataPage}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-touch items-center gap-2 font-bold text-action underline underline-offset-4"
            >
              {t("rules", { name })}
              <ExternalLink aria-hidden className="size-5 shrink-0" />
              <span className="sr-only">({details("newTab")})</span>
            </a>
          </p>
        ) : null,
      )}
    </>
  );
}
