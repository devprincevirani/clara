"use client";

import { Camera } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { useScan } from "@/features/scan/photo/scan-provider";
import { useLastList } from "@/features/scan/use-last-list";
import { Link, usePathname } from "@/i18n/navigation";
import { useReady } from "@/lib/use-ready";
import { Container } from "./container";
import { Logo } from "./logo";
import styles from "./site-header.module.css";
import { SiteMenu } from "./site-menu";
import { useScrolled } from "./use-scrolled";

const { home, check, result, about, privacy, terms } = site.links;
/** Each screen has one filled button. These pages have no other one. */
const withoutButton: string[] = [home, about, privacy, terms];
const slotId = "header-actions";

/** What the result lays in the header, in the place of "Scan a label". */
export function HeaderActions({ children }: { children: ReactNode }) {
  const ready = useReady();
  return ready ? createPortal(children, document.getElementById(slotId)!) : null;
}

/** The way back to the list of this tab. The result itself does not need it. */
function LastList({ path }: { path: string }) {
  const t = useTranslations("header");
  const list = useLastList();
  if (!list || path === result || (path === check && list === "check")) return null;
  return (
    <Link href={site.links[list]} className={styles.link}>
      {t(path === check ? "backToResult" : "lastResult")}
    </Link>
  );
}

/**
 * The name of the app and the ways to go on, the same on every page. On a phone
 * it goes away while the person reads down, and comes back on the way up.
 */
export function SiteHeader() {
  const t = useTranslations("header");
  const pages = useTranslations("footer");
  const path = usePathname();
  const { top, past, down } = useScrolled();
  const { setTyping } = useScan();
  // The first screen of the home page has the same buttons itself.
  const withScan = path !== result && (path !== home || past);

  /** The links go to the home page. Here: its photo buttons, or the text box. */
  function start(typing: boolean) {
    setTyping(typing);
    if (path === home) window.scrollTo(0, 0);
  }

  return (
    <header
      // The result has no photo below it.
      data-top={(top && path !== result) || undefined}
      data-down={down || undefined}
      // There the photo of the label stays at the top.
      data-still={path === check || undefined}
      className={styles.header}
    >
      <Container className="flex min-h-16 items-center gap-x-3 lg:gap-x-7">
        <Link href={home} className="inline-flex min-h-touch items-center">
          <Logo />
        </Link>
        <nav aria-label={t("pages")} className="hidden gap-x-7 lg:flex">
          {(["about", "privacy"] as const).map((page) => (
            <Link
              key={page}
              href={site.links[page]}
              aria-current={path === site.links[page] ? "page" : undefined}
              className={styles.link}
            >
              {pages(page)}
            </Link>
          ))}
        </nav>
        <div className={styles.actions}>
          <LastList path={path} />
          <div id={slotId} className="contents" />
          {withScan ? (
            <Button
              asChild
              variant={withoutButton.includes(path) ? "primary" : "secondary"}
              className="hidden lg:inline-flex"
            >
              <Link href={home} onClick={() => start(false)}>
                <Camera aria-hidden className="size-6" />
                {t("scan")}
              </Link>
            </Button>
          ) : null}
          <SiteMenu path={path} onStart={start} />
        </div>
      </Container>
    </header>
  );
}
