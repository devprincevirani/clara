import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { Container } from "./container";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    // Only the logo can be clicked: a page may lay its own actions beside it.
    <header className="pointer-events-none relative z-10">
      <Container className="flex min-h-16 items-center">
        <Link
          href={site.links.home}
          className="pointer-events-auto inline-flex min-h-touch items-center"
        >
          <Logo />
        </Link>
      </Container>
    </header>
  );
}
