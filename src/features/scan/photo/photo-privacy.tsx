import { useFormatter, useTranslations } from "next-intl";
import { site } from "@/config/site";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import { Link } from "@/i18n/navigation";

/** Says what happens to a photo, before the shopper sends it. */
export function PhotoPrivacy({ readers }: { readers: PhotoCompany[] }) {
  const t = useTranslations("photo");
  const format = useFormatter();
  const list = (companies: PhotoCompany[]) =>
    format.list(
      companies.map(({ name }) => name),
      { type: "disjunction" },
    );
  const learning = readers.filter(({ learns }) => learns);

  return (
    <p>
      {t("privacy", { names: list(readers) })}{" "}
      {learning.length > 0 ? `${t("learns", { names: list(learning) })} ` : null}
      {/* The padding only makes the place to tap larger. */}
      <Link
        href={site.links.privacy}
        className="py-3.5 font-semibold underline underline-offset-4"
      >
        {t("privacyMore")}
      </Link>
    </p>
  );
}
