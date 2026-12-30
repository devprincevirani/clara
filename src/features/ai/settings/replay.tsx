"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useCalm } from "@/lib/use-calm";

type ReplayProps = { label: string; text: string; children: ReactNode };

/** Plays the movements of a picture again, by drawing the picture anew. */
export function Replay({ label, text, children }: ReplayProps) {
  const [round, setRound] = useState(0);
  const start = useRef<HTMLDivElement>(null);
  const calm = useCalm();

  function play() {
    setRound(round + 1);
    // On a phone the picture is longer than the screen.
    if (start.current && start.current.getBoundingClientRect().top < 0) {
      start.current.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    }
  }

  return (
    <>
      <div ref={start} />
      <Fragment key={round}>{children}</Fragment>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-gutter pb-9">
        <Button size="large" onClick={play} className="max-sm:w-full">
          {label}
        </Button>
        <p className="flex-[1_1_18rem] text-lg text-ink-soft">{text}</p>
      </div>
    </>
  );
}
