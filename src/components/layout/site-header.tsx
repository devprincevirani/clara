import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { Container } from "./container";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex min-h-16 items-center">
        <Link
          href={site.links.home}
          className="inline-flex min-h-touch items-center"
        >
          <Logo />
        </Link>
      </Container>
    </header>
  );
}
