import type { CSSProperties, ReactNode } from "react";
import styles from "./usage.module.css";

/** Roughly how wide a text is in our narrow font, measured in font sizes. */
function widthOf(text: string) {
  const widths = Array.from(text, (sign) =>
    /\p{L}/u.test(sign) ? 0.52 : /[\d$]/.test(sign) ? 0.46 : 0.2,
  );
  return widths.reduce((sum, width) => sum + width, 0);
}

/** For texts such as "<big>6 of 300</big> <by>photos today</by>". */
export const bigTags = {
  /** As large as it can be without a second line. */
  big: (chunks: ReactNode) => (
    <span
      className={styles.big}
      style={{ "--wide": widthOf([chunks].flat().join("")) } as CSSProperties}
    >
      {chunks}
    </span>
  ),
  by: (chunks: ReactNode) => <span className={styles.by}>{chunks}</span>,
};
