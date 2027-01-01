import { site } from "@/config/site";

/** A C that is a magnifying glass. "src/app/icon.svg" has the same shape. */
const sign =
  "M40.19 31.7L60.74 52.26A6 6 0 0 1 52.26 60.74L40.65 49.13A26 26 0 1 1 49.13 13.35L40.19 22.3A14 14 0 1 0 40.19 31.7z";

/** The sign and a name: the app, or a part of it such as "Clara staff". */
export function Logo({ name = site.name }: { name?: string }) {
  return (
    <span className="inline-flex items-center gap-[0.16em] text-[1.75rem] leading-none font-extrabold tracking-[-0.018em] whitespace-nowrap [font-stretch:78%] min-[23.75rem]:text-[2rem]">
      <svg aria-hidden viewBox="0 0 64 64" className="size-[0.8em] shrink-0">
        <path fill="currentColor" d={sign} />
      </svg>
      {name}
    </span>
  );
}
