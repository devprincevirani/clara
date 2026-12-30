"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { clipFile, clipStill } from "@/config/pictures";
import { useCalm } from "@/lib/use-calm";

/** Colour spreads in water. It plays once, each time it comes into view. */
export function ColourClip() {
  const t = useTranslations("home.additives");
  const calm = useCalm();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        // A phone that saves power does not allow it. Then the photo stays.
        if (entry?.isIntersecting) element.play().catch(() => {});
        else element.pause();
      },
      { threshold: 0.35 },
    );
    seen.observe(element);
    return () => seen.disconnect();
  }, [calm]);

  if (calm) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- already small, see scripts/make-pictures.ts
      <img src={clipStill("colour")} alt="" loading="lazy" className="size-full object-cover" />
    );
  }

  const Icon = playing ? Pause : Play;
  return (
    <>
      <video
        ref={video}
        src={clipFile("colour")}
        poster={clipStill("colour")}
        muted
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        aria-hidden
        className="size-full object-cover"
      />
      <button
        type="button"
        aria-label={t(playing ? "stop" : "play")}
        onClick={() => {
          if (playing) video.current?.pause();
          else video.current?.play().catch(() => {});
        }}
        className="absolute right-4 bottom-4 inline-flex size-12 items-center justify-center rounded-full bg-night text-paper transition-transform hover:scale-105"
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </>
  );
}
