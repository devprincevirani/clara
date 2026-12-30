import { useTranslations } from "next-intl";
import { Container } from "./container";

export function SiteFooter() {
  const t = useTranslations("footer");

  return (
    <footer className="bg-surface">
      <Container className="grid gap-x-12 gap-y-4 py-8 text-ink-soft lg:grid-cols-2">
        <p className="max-w-2xl">{t("disclaimer")}</p>
        <p className="max-w-2xl">{t("pictures")}</p>
      </Container>
    </footer>
  );
}
