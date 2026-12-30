import type { CSSProperties } from "react";
import { ingredientPhotos } from "@/config/pictures";
import type { ResultItem } from "@/features/ingredients/result";
import { Stage } from "@/features/pictures/stage";
import { cn } from "@/lib/cn";
import { labelRuns } from "../../label-segments";
import { needsLook } from "../filters";
import { useResult } from "../result-context";
import styles from "./details.module.css";
import { Magnifier } from "./magnifier";

/** The words around it on the label, so many on each side. */
const around = 4;

/** Without a photo we show what we really have: the label itself. */
function LabelPiece({ item }: { item: ResultItem }) {
  const { result } = useResult();
  const runs = labelRuns(result.items);
  const at = runs.findIndex((run) => run.item?.key === item.key);
  const longest = Math.max(6, ...item.name.split(/[\s-]+/).map((word) => word.length));

  return (
    <div
      aria-hidden
      className={cn(styles.piece, needsLook(item) && styles.look)}
      style={{ "--longest": longest } as CSSProperties}
    >
      <p>
        {at < 0 ? (
          <mark>{item.text}</mark>
        ) : (
          runs.slice(Math.max(0, at - around), at + around + 1).map((run, index) => (
            <span key={index}>
              {run.before}
              {run.item?.key === item.key ? (
                <mark className={run.text.length < 15 ? styles.whole : undefined}>
                  {run.text}
                </mark>
              ) : (
                run.text
              )}
              {run.after}
            </span>
          ))
        )}
      </p>
    </div>
  );
}

/** The large picture of the details. It fills the nearest "relative" box. */
export function LargePicture({ item }: { item: ResultItem }) {
  const record = useResult().recordOf(item);
  const picture = record && ingredientPhotos[record.slug];
  if (!picture) return <LabelPiece item={item} />;
  return (
    <>
      <Stage name={picture.name} sizes="(min-width: 64rem) 58vw, 100vw" />
      {picture.name === "bread" ? <Magnifier /> : null}
    </>
  );
}
