"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { site } from "@/config/site";
import styles from "./staff-bar.module.css";

/** One of the main pages. The texts come from the server, and only the allowed ones. */
export type Place = {
  href: string;
  label: string;
  /** How the addresses of its inner pages start. Without it: with "href". */
  inside?: string;
  /** The words of the link that leads from an inner page to this place. */
  back?: string;
  /** What waits there: the number, and the same in words for a screen reader. */
  waiting?: { count: number; text: string };
};

const isInside = (path: string, { href, inside = `${href}/` }: Place) => path.startsWith(inside);

/** The places in one row. It moves sideways when they do not fit. */
export function PlaceLinks({ places, label }: { places: Place[]; label: string }) {
  const path = usePathname();
  const row = useRef<HTMLElement>(null);

  // The place where you are is always in sight.
  useEffect(() => {
    const here = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (!row.current || !here) return;
    row.current.scrollLeft = here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2;
  }, [path]);

  return (
    <nav ref={row} aria-label={label} className={styles.places}>
      <ul>
        {places.map((place) => (
          <li key={place.href}>
            <Link
              href={place.href}
              aria-current={path === place.href ? "page" : isInside(path, place) || undefined}
            >
              {place.label}
              {place.waiting && place.waiting.count > 0 ? (
                <>
                  <span aria-hidden className={styles.waiting}>
                    {place.waiting.count}
                  </span>
                  <span className="sr-only">, {place.waiting.text}</span>
                </>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** From an inner page to its place. On a phone it stands where the name was. */
export function BackLink({ places }: { places: Place[] }) {
  const path = usePathname();
  const asked = useSearchParams().get("word");
  // Somebody writes this record for a word, so that word is where they came from.
  const word = path === site.links.recordNew ? asked : null;
  const place = places.find((one) =>
    word ? one.href === site.links.unknownWords : isInside(path, one),
  );
  if (!place) return null;

  return (
    <nav aria-label={place.back} className={styles.back}>
      <Link href={word ? `${place.href}?word=${encodeURIComponent(word)}` : place.href}>
        <ArrowLeft aria-hidden strokeWidth={2.6} />
        {place.back}
      </Link>
    </nav>
  );
}
