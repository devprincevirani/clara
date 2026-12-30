import type { ReactNode } from "react";
import type { PhotoName } from "@/config/pictures";
import { Stage } from "@/features/pictures/stage";

type PageIntroProps = {
  title: string;
  body: string;
  /** The food photo beside the words. */
  photo?: PhotoName;
  children?: ReactNode;
};

/** A page with one message: large words, one action and a real food photo. */
export function PageIntro({ title, body, photo = "cocoa", children }: PageIntroProps) {
  return (
    <div
      data-night-page
      className="-mt-16 grid min-h-[max(34rem,88svh)] grid-rows-[34svh_auto] lg:grid-cols-2 lg:grid-rows-1"
    >
      <div className="relative lg:order-2">
        <Stage name={photo} sizes="(min-width: 64rem) 50vw, 100vw" />
      </div>
      <div className="px-gutter py-10 lg:self-center lg:pt-24">
        <h1 className="max-w-3xl text-title">{title}</h1>
        <p className="mt-5 max-w-xl text-xl text-ink-soft">{body}</p>
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </div>
  );
}
