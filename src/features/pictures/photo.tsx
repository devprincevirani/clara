import { photoFile, cutoutFile, type PhotoName } from "@/config/pictures";
import { cn } from "@/lib/cn";
import styles from "./pictures.module.css";

/** The part of a photo that stays in view when its frame is narrow or low. */
const focus: Partial<Record<PhotoName, string>> = {
  atta: "50% 34%",
  bread: "62% 40%",
  caramel: "46% 40%",
  cocoa: "46% 60%",
  flour: "50% 34%",
  milk: "44% 88%",
  soy: "30% 70%",
  wheat: "38% 40%",
  yellow: "46% 40%",
};

type PhotoProps = {
  name: PhotoName;
  /**
   * thumb: smaller than 90 pixels. square: a small tile. full: the whole photo.
   * tile: square on a phone, and the whole photo on wide screens.
   */
  crop?: "thumb" | "square" | "full" | "tile";
  /** How wide the photo is on screen, so the browser loads the right size. */
  sizes?: string;
  /** Leave it empty when the words beside the photo say the same. */
  alt?: string;
  /** For the first photos on the screen. The others load when they come near. */
  eager?: boolean;
  className?: string;
};

/** A real photo. It fills the nearest box that has "relative". */
export function Photo({
  name,
  crop = "square",
  sizes = "100vw",
  alt = "",
  eager = false,
  className,
}: PhotoProps) {
  const loading = eager ? "eager" : "lazy";
  const large = `${photoFile(name, 900)} 900w, ${photoFile(name, 1600)} 1600w`;

  if (name === "sugar" && crop !== "thumb") {
    return (
      <span className={cn(styles.photo, styles.spoon, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- already small, see scripts/make-pictures.ts */}
        <img src={cutoutFile("sugar")} alt={alt} loading={loading} />
      </span>
    );
  }
  return (
    <span
      className={cn(styles.photo, className)}
      style={{ "--focus": focus[name] } as React.CSSProperties}
    >
      <picture>
        {crop === "tile" ? (
          <source media="(min-width: 64rem)" srcSet={large} sizes={sizes} />
        ) : null}
        <img
          src={photoFile(name, crop === "thumb" ? 160 : crop === "full" ? 900 : 480)}
          srcSet={crop === "full" ? large : undefined}
          sizes={crop === "full" ? sizes : undefined}
          alt={alt}
          loading={loading}
        />
      </picture>
    </span>
  );
}
