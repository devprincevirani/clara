import { useTranslations } from "next-intl";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { Container } from "./container";

const pages = ["about", "privacy", "terms"] as const;

export function SiteFooter() {
  const t = useTranslations("footer");

  return (
    <footer className="bg-surface">
      <Container className="grid gap-x-12 gap-y-4 pt-6 pb-8 text-ink-soft lg:grid-cols-2">
        <nav aria-label={t("links")} className="lg:col-span-2">
          <ul className="flex flex-wrap gap-x-8">
            {pages.map((page) => (
              <li key={page}>
                <Link
                  href={site.links[page]}
                  className="inline-flex min-h-touch items-center text-xl font-bold text-ink underline decoration-control decoration-2 underline-offset-4 transition-colors hover:decoration-current"
                >
                  {t(page)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="max-w-2xl">{t("disclaimer")}</p>
        <p className="max-w-2xl">{t("pictures")}</p>
      </Container>
    </footer>
  );
}
