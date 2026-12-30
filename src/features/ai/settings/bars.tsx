import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";
import styles from "./platform.module.css";
import type { Scale } from "./scale";

type BarProps = {
  label: string;
  value: ReactNode;
  scale: Scale;
  tick: (value: number) => string;
  children: ReactNode;
};

function Bar({ label, value, scale, tick, children }: BarProps) {
  return (
    <div className={styles.bar}>
      <p className={styles.label}>{label}</p>
      <p className={styles.number}>{value}</p>
      <div aria-hidden className={styles.plot}>
        {children}
      </div>
      <div aria-hidden className={styles.ticks}>
        {scale.ticks.map((at) => (
          <span key={at}>{tick(at)}</span>
        ))}
      </div>
    </div>
  );
}

const share = (value: number, { max }: Scale) =>
  ({ "--share": `${(value / max) * 100}%` }) as CSSProperties;

type TimeBarProps = { seconds: number; scale: Scale };

export function TimeBar({ seconds, scale }: TimeBarProps) {
  const t = useTranslations("staff.platform.models");
  const format = useFormatter();
  const last = scale.ticks.at(-1);

  return (
    <Bar
      label={t("timeLong")}
      value={t.rich("seconds", { seconds, u: (unit) => <small>{unit}</small> })}
      scale={scale}
      tick={(at) => (at === last ? t("secondsTick", { seconds: at }) : format.number(at))}
    >
      <i className={styles.time} style={share(seconds, scale)} />
    </Bar>
  );
}

/** How many blocks the longest possible bar of tokens has. */
export const blocks = 20;

type TokenBarProps = { input: number; output: number; scale: Scale };

export function TokenBar({ input, output, scale }: TokenBarProps) {
  const t = useTranslations("staff.platform.models");
  const format = useFormatter();

  return (
    <div>
      <Bar
        label={t("tokensLong", { block: scale.max / blocks })}
        value={format.number(input + output)}
        scale={scale}
        tick={(at) => format.number(at)}
      >
        <span className={styles.tokens} style={{ "--blocks": blocks } as CSSProperties}>
          <i className={styles.out} style={share(input + output, scale)} />
          <i className={styles.in} style={share(input, scale)} />
        </span>
      </Bar>
      <p className={styles.parts}>
        <span className={styles.in}>{t("in", { count: input })}</span>{" "}
        <span className={styles.out}>{t("out", { count: output })}</span>
      </p>
    </div>
  );
}
