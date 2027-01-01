import { Camera, History, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { site } from "@/config/site";
import { useLastList } from "@/features/scan/use-last-list";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useReady } from "@/lib/use-ready";
import { Container } from "./container";
import { Logo } from "./logo";
import styles from "./site-header.module.css";

const { home, result } = site.links;
const button =
  "-mr-2 inline-flex min-h-touch items-center rounded-control px-2 font-semibold lg:hidden";

type SiteMenuProps = {
  path: string;
  /** Opens the start of the app: the photo buttons, or the text box. */
  onStart: (typing: boolean) => void;
};

/** On a phone: all ways of the app in one place. */
export function SiteMenu({ path, onStart }: SiteMenuProps) {
  const t = useTranslations("header");
  const common = useTranslations("common");
  const photo = useTranslations("photo");
  const pages = useTranslations("footer");
  const ready = useReady();
  const list = useLastList();
  /** The page it was opened on. Another page closes it. */
  const [openOn, setOpenOn] = useState<string | null>(null);
  const typing = useRef(false);

  return (
    <Dialog.Root
      open={openOn === path}
      onOpenChange={(open) => setOpenOn(open ? path : null)}
    >
      <Dialog.Trigger disabled={!ready} className={button}>
        {t("menu")}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.veil} />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn("day", styles.sheet)}
          onCloseAutoFocus={(event) => {
            if (!typing.current) return;
            // Only now can the cursor go to the text box, and not back to "Menu".
            event.preventDefault();
            typing.current = false;
            onStart(true);
          }}
        >
          <Container className="flex min-h-16 items-center justify-between">
            <Logo />
            <Dialog.Title className="sr-only">{t("menu")}</Dialog.Title>
            <Dialog.Close className={button}>{common("close")}</Dialog.Close>
          </Container>
          <Container>
            <nav aria-label={t("pages")}>
              <Link
                href={home}
                className={styles.entry}
                onClick={() => {
                  setOpenOn(null);
                  onStart(false);
                }}
              >
                <Camera aria-hidden />
                {t("scan")}
              </Link>
              <Link
                href={home}
                className={styles.entry}
                onClick={() => {
                  setOpenOn(null);
                  typing.current = true;
                }}
              >
                <Pencil aria-hidden />
                {photo("type")}
              </Link>
              {list && path !== result ? (
                <Link href={site.links[list]} className={styles.entry}>
                  <History aria-hidden />
                  {t("lastResult")}
                </Link>
              ) : null}
              {(["about", "privacy", "terms"] as const).map((page) => (
                <Link
                  key={page}
                  href={site.links[page]}
                  aria-current={path === site.links[page] ? "page" : undefined}
                  className={styles.entry}
                >
                  {pages(page)}
                </Link>
              ))}
            </nav>
          </Container>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
