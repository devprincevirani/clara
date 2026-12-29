import { useTranslations } from "next-intl";
import { Container } from "./container";

export function SiteFooter() {
  const t = useTranslations("footer");

  return (
    <footer className="border-t border-line bg-surface">
      <Container className="py-8">
        <p className="max-w-2xl text-ink-soft">{t("disclaimer")}</p>
      </Container>
    </footer>
  );
}
