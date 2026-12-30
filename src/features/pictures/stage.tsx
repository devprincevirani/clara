import type { CSSProperties } from "react";
import { cutoutFile, photoFile, type PhotoName } from "@/config/pictures";
import { cn } from "@/lib/cn";
import styles from "./pictures.module.css";

type Piece = {
  file: string;
  /** Place and size in percent of the frame. */
  x: number;
  y: number;
  size: number;
  /** How far it moves with the mouse. Near things move more. */
  depth: number;
  turn: number;
  blur?: number;
};

type Look = {
  /** The part of the photo that stays in view. */
  focus?: string;
  /** Instead of the whole photo: the thing without its background. */
  object?: { file: string; ground: string; style: CSSProperties };
  /** Loose pieces in front of the photo, cut out of the same photo. */
  pieces?: Piece[];
};

const looks: Partial<Record<PhotoName, Look>> = {
  atta: { focus: "50% 45%" },
  bread: { focus: "56% 50%" },
  caramel: { focus: "46% 40%" },
  yellow: { focus: "46% 40%" },
  flour: { focus: "50% 45%" },
  cocoa: {
    focus: "46% 60%",
    pieces: [
      { file: "cocoa-b", x: 62, y: 20, size: 26, depth: 46, turn: -14 },
      { file: "cocoa-c", x: 8, y: 34, size: 15, depth: 78, turn: 24, blur: 1.5 },
      { file: "cocoa-b", x: 38, y: 6, size: 11, depth: 26, turn: 160 },
    ],
  },
  soy: {
    focus: "20% 92%",
    pieces: [
      { file: "soy-a", x: 70, y: 16, size: 9, depth: 60, turn: 0 },
      { file: "soy-b", x: 56, y: 34, size: 7, depth: 36, turn: 40 },
      { file: "soy-c", x: 82, y: 40, size: 6, depth: 44, turn: -30 },
      { file: "soy-a", x: 12, y: 22, size: 7.5, depth: 70, turn: 90, blur: 1 },
    ],
  },
  peanut: {
    pieces: [
      { file: "peanut-a", x: 66, y: 8, size: 15, depth: 62, turn: 10 },
      { file: "peanut-b", x: 12, y: 16, size: 15, depth: 40, turn: -12 },
      { file: "peanut-c", x: 46, y: 24, size: 7, depth: 84, turn: 34, blur: 1 },
    ],
  },
  sugar: {
    object: {
      file: "sugar",
      ground: "var(--color-slate)",
      style: {
        width: "max(72cqw, min(136cqw, 200cqh))",
        left: "calc(50cqw - max(72cqw, min(136cqw, 200cqh)) * 0.72)",
        top: "50%",
        translate: "0 -58%",
      },
    },
  },
  milk: {
    object: {
      file: "milk",
      ground: "#566577",
      style: { left: "50%", top: "9%", width: "min(88cqw, 66cqh)", translate: "-50% 0" },
    },
  },
  eggs: {
    object: {
      file: "eggs",
      ground: "#50606b",
      style: { left: "50%", top: "14%", height: "62%", translate: "-50% 0" },
    },
  },
  fish: {
    object: {
      file: "fish",
      ground: "#7c8a93",
      style: { left: "50%", top: "24%", width: "min(86cqw, 110cqh)", translate: "-50% 0" },
    },
  },
};

type StageProps = {
  name: PhotoName;
  sizes?: string;
  className?: string;
};

/**
 * A large real photo in layers. It fills the nearest box that has "relative".
 * Give a box around it the ref of useFollow, and the layers move with you.
 */
export function Stage({ name, sizes = "100vw", className }: StageProps) {
  const { focus, object, pieces = [] } = looks[name] ?? {};

  /* eslint-disable @next/next/no-img-element -- already small, see scripts/make-pictures.ts */
  return (
    <div
      aria-hidden
      className={cn(styles.stage, className)}
      style={{ "--focus": focus, "--ground": object?.ground } as CSSProperties}
    >
      {object ? (
        <img
          src={cutoutFile(object.file)}
          alt=""
          className={styles.object}
          style={object.style}
        />
      ) : (
        <img
          src={photoFile(name, 900)}
          srcSet={`${photoFile(name, 900)} 900w, ${photoFile(name, 1600)} 1600w`}
          sizes={sizes}
          alt=""
          className={styles.back}
        />
      )}
      {pieces.map(({ file, x, y, size, depth, turn, blur = 0 }) => (
        <div
          key={`${file} ${x}`}
          className={styles.piece}
          style={
            {
              left: `${x}%`,
              top: `${y}%`,
              width: `max(${size}cqw, ${size * 5}px)`,
              "--depth": depth,
              "--turn": `${turn}deg`,
              "--blur": `${blur}px`,
              "--delay": `-${x % 7}s`,
            } as CSSProperties
          }
        >
          <img src={cutoutFile(file)} alt="" />
        </div>
      ))}
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}
