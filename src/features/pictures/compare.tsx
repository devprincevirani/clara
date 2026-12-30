"use client";

import { ChevronsLeftRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type CSSProperties } from "react";
import { photoFile } from "@/config/pictures";
import { cn } from "@/lib/cn";
import styles from "./pictures.module.css";

/** What an emulsifier does: oil and water apart, fat and water mixed. */
export function Compare({ sizes = "100vw", className }: { sizes?: string; className?: string }) {
  const t = useTranslations("pictures.compare");
  const [at, setAt] = useState(50);
  const both = [
    { name: "oilwater", alt: t("apartPhoto") },
    { name: "milk", alt: t("mixedPhoto") },
  ] as const;

  return (
    <div
      className={cn(styles.compare, className)}
      style={{ "--at": `${at}%` } as CSSProperties}
    >
      {both.map(({ name, alt }) => (
        // eslint-disable-next-line @next/next/no-img-element -- already small, see scripts/make-pictures.ts
        <img
          key={name}
          src={photoFile(name, 900)}
          srcSet={`${photoFile(name, 900)} 900w, ${photoFile(name, 1600)} 1600w`}
          sizes={sizes}
          alt={alt}
          loading="lazy"
          className={name === "milk" ? styles.second : undefined}
        />
      ))}
      <span aria-hidden className={styles.handle}>
        <ChevronsLeftRight strokeWidth={2.4} />
      </span>
      <span className={cn(styles.side, "left-4")}>{t("apart")}</span>
      <span className={cn(styles.side, "right-4")}>{t("mixed")}</span>
      <input
        type="range"
        min={4}
        max={96}
        value={at}
        aria-label={t("slider")}
        onChange={(event) => setAt(event.target.valueAsNumber)}
      />
    </div>
  );
}
