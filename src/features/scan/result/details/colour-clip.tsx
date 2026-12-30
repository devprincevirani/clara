import { ChevronsLeftRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { clipFile, clipStill, type ClipName } from "@/config/pictures";
import styles from "./details.module.css";

/** A colour spreads in water. It plays once, and then you move it yourself. */
export function ColourClip({ name }: { name: ClipName }) {
  const t = useTranslations("details");
  const video = useRef<HTMLVideoElement>(null);
  /** From 0 to 1. */
  const [at, setAt] = useState(0);
  /** True as soon as the person moves it. */
  const mine = useRef(false);
  const wanted = useRef<number | null>(null);

  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const follow = () => {
      if (mine.current) return;
      if (clip.duration) setAt(clip.currentTime / clip.duration);
      if (!clip.ended) frame = requestAnimationFrame(follow);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || mine.current) return;
        observer.disconnect();
        // It may not play by itself, for example to save power. Dragging works.
        clip.play().then(follow, () => {});
      },
      { threshold: 0.6 },
    );
    observer.observe(clip);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  /** One jump at a time: a phone cannot follow every small movement. */
  function jump() {
    const clip = video.current;
    if (!clip?.duration || clip.seeking || wanted.current === null) return;
    // Not quite the end, where some browsers show nothing.
    clip.currentTime = wanted.current * (clip.duration - 0.05);
    wanted.current = null;
  }

  return (
    <div className={styles.clip} style={{ "--at": at } as CSSProperties}>
      <video
        ref={video}
        src={clipFile(name)}
        poster={clipStill(name)}
        muted
        playsInline
        preload="auto"
        aria-hidden
        onSeeked={jump}
        onLoadedMetadata={jump}
      />
      <span aria-hidden className={styles.track}>
        <span>
          <ChevronsLeftRight strokeWidth={2.4} />
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.001}
        value={at}
        aria-label={t("colourSlider")}
        onChange={(event) => {
          mine.current = true;
          video.current?.pause();
          wanted.current = event.target.valueAsNumber;
          setAt(event.target.valueAsNumber);
          jump();
        }}
      />
    </div>
  );
}
