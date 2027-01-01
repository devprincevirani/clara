"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import styles from "./token-pieces.module.css";

/** Where the label is cut, in percent. Between the lines, so words stay whole. */
const rows = [0, 28.2, 42.9, 57.5, 72.2, 100];
const columns = 10;

/** One piece: its place on the label, and where it goes when it is cut off. */
const pieces = rows.slice(1).flatMap((bottom, row) =>
  Array.from({ length: columns }, (_, column) => {
    const top = rows[row] ?? 0;
    const height = bottom - top;
    const place = row * columns + column;
    return {
      left: `${column * columns}%`,
      top: `${top}%`,
      height: `${height}%`,
      backgroundSize: `${columns * 100}% ${10_000 / height}%`,
      backgroundPosition: `${(column * 100) / (columns - 1)}% ${(top / (100 - height)) * 100}%`,
      "--place": place,
      "--x": column - (columns - 1) / 2,
      "--y": row - 2,
      // Looks by chance, but is the same on the server and in the browser.
      "--turn": ((place * 37) % 7) / 2 - 1.5,
    } as CSSProperties;
  }),
);

/** Shows what a token is: our sample label, cut into small pieces. */
export function TokenPieces() {
  const t = useTranslations("staff.platform.tokens");
  const [cut, setCut] = useState(false);
  const label = useRef<HTMLDivElement>(null);

  // Cuts the label once when it comes into view.
  useEffect(() => {
    if (!label.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setCut(true);
        observer.disconnect();
      },
      { threshold: 0.7 },
    );
    observer.observe(label.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={`night ${styles.tokens}`}>
      <div>
        <h3 className="text-heading">{t("title")}</h3>
        <p>{t("body")}</p>
        <p>{t("how")}</p>
        <Button
          size="large"
          variant="secondary"
          className="mt-6 max-sm:w-full"
          onClick={() => setCut(!cut)}
        >
          {cut ? t("join") : t("cut")}
        </Button>
      </div>
      <div className={styles.space}>
        <div
          ref={label}
          role="img"
          aria-label={t("alt")}
          className={styles.label}
          data-cut={cut}
        >
          {pieces.map((style, place) => (
            <i key={place} style={style} />
          ))}
        </div>
      </div>
    </section>
  );
}
