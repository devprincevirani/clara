import { useTranslations } from "next-intl";
import Link from "next/link";
import { ViewTransition, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import type { PhotoName } from "@/config/pictures";
import { site } from "@/config/site";
import { Photo } from "@/features/pictures/photo";
import { makeMain, stopUsing } from "../actions";
import type { listRoute } from "../repository";
import { Replay } from "./replay";
import styles from "./photo-way.module.css";

type Route = Awaited<ReturnType<typeof listRoute>>;
type RouteModel = Route[number]["model"];

/** Ingredients of the pack in the photo, in the order of its label. */
const result = ["flour", "sugar", "cocoa", "milk", "salt", "soy"] as const satisfies
  PhotoName[];

type LineProps = { word: string; className?: string; up?: boolean };

/** A line between two parts of the picture, and what goes along it. */
function Line({ word, className, up }: LineProps) {
  const path = up ? "M0 100C50 100 50 0 100 0" : "M0 0C50 0 50 100 100 100";
  const line = (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d={path} />
    </svg>
  );
  return (
    <span aria-hidden className={`${styles.line} ${className}`}>
      {line}
      <span className={styles.light}>{line}</span>
      <b>{word}</b>
    </span>
  );
}

function ModelInUse({ model, backup }: { model: RouteModel; backup: number }) {
  const t = useTranslations("staff.ai.inUse");
  const way = useTranslations("staff.ai.way");
  const isMain = backup === 0;

  return (
    <li className={isMain ? `day ${styles.main}` : styles.backup}>
      {isMain ? (
        <>
          <Line up word={way("sent")} className={styles.in} />
          <Line word={way("read")} className={styles.out} />
        </>
      ) : null}
      <p className="leading-snug">
        <strong>{isMain ? t("main") : t("backup", { number: backup })}</strong>{" "}
        {isMain ? t("mainHint") : t("backupHint")}
      </p>
      <h3 className={styles.model}>{model.modelId}</h3>
      {model.testPassed === false ? (
        <p className="mt-1 font-bold">{t("failed")}</p>
      ) : null}
      <div className={styles.buttons}>
        <Link
          href={site.links.aiPlatform(model.platform.id)}
          className="mr-auto inline-flex min-h-touch items-center underline underline-offset-4"
        >
          {model.platform.name}
        </Link>
        <div>
          {isMain ? null : (
            <form action={makeMain.bind(null, model.id)}>
              <SubmitButton variant="secondary">{t("makeMain")}</SubmitButton>
            </form>
          )}
          <form action={stopUsing.bind(null, model.id)}>
            <SubmitButton variant="secondary">{t("stop")}</SubmitButton>
          </form>
        </div>
      </div>
    </li>
  );
}

type NoModelProps = { platforms: { id: string; name: string }[] };

/** The way is broken off here, because nothing reads the photo. */
function NoModel({ platforms: [first] }: NoModelProps) {
  const t = useTranslations("staff.ai");
  return (
    <div className={styles.empty}>
      <h2 className="text-title max-sm:text-[2.875rem]">{t("inUse.empty")}</h2>
      <p className="mt-4 max-w-md text-lg text-ink-soft">
        {t("inUse.emptyBody")} {first ? t("inUse.chooseModel") : null}
      </p>
      {/* Without a platform, the button at the top of the page is the next step. */}
      {first ? (
        <Button asChild size="large" className="mt-6 max-sm:w-full">
          <Link href={site.links.aiPlatform(first.id)}>{t("inUse.open", { name: first.name })}</Link>
        </Button>
      ) : null}
    </div>
  );
}

type PhotoWayProps = NoModelProps & { route: Route };

/**
 * What happens to a photo, as a picture: the photo, the main model, the
 * backups and the ingredients. All models on it are the real ones.
 */
export function PhotoWay({ route, platforms }: PhotoWayProps) {
  const t = useTranslations("staff.ai");
  const inUse = route.length > 0;

  const way = (
    <div className={styles.way} data-broken={!inUse}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already small, see scripts/make-pictures.ts */}
      <img src="/pictures/label/pack.webp" alt={t("way.photo")} className={styles.photo} />
      {inUse ? (
        <div className={styles.models}>
          <h2 className="sr-only">{t("inUse.title")}</h2>
          <ol>
            {route.map(({ model }, place) => (
              <ViewTransition key={model.id} default="none" update="staff-move">
                <ModelInUse model={model} backup={place} />
              </ViewTransition>
            ))}
          </ol>
        </div>
      ) : (
        <NoModel platforms={platforms} />
      )}
      <div role="img" aria-label={t("way.result")} className={styles.result}>
        {result.map((name, place) => (
          <span key={name} style={{ "--place": place } as CSSProperties}>
            <Photo name={name} eager />
            <span className={styles.word}>{t(`way.words.${name}`)}</span>
          </span>
        ))}
      </div>
    </div>
  );

  if (!inUse) return way;
  return (
    <Replay
      label={t("way.again")}
      text={
        route.length > 1
          ? t("inUse.withBackup", { count: route.length - 1 })
          : t("inUse.withoutBackup")
      }
    >
      {way}
    </Replay>
  );
}
