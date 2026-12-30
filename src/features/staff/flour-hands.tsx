import { ViewTransition } from "react";
import { cutoutFile, photoFile } from "@/config/pictures";
import styles from "./entrance.module.css";

/**
 * Hands full of flour, in two layers of the same real photo. The pile below
 * them grows with "--done", from 0 to 1.
 */
export function FlourHands() {
  /* eslint-disable @next/next/no-img-element -- already small, see scripts/make-pictures.ts */
  return (
    <ViewTransition name="staff-photo" share="photo" default="none">
      <div aria-hidden className={styles.flour}>
        <div>
          <img src={photoFile("flour", 900)} alt="" className={styles.pile} />
          <img
            src={cutoutFile("flour")}
            alt=""
            fetchPriority="high"
            className={styles.hands}
          />
        </div>
      </div>
    </ViewTransition>
  );
  /* eslint-enable @next/next/no-img-element */
}
