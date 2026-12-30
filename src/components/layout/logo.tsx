import { site } from "@/config/site";

/** An ingredient panel with one word explained. The same drawing is in app/icon.svg. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight text-ink">
      <svg aria-hidden viewBox="0 0 32 32" className="size-8">
        <rect x="3.5" y="2.5" width="25" height="27" rx="4" className="fill-paper stroke-ink" strokeWidth="3" />
        <path d="M3.5 6.5a4 4 0 0 1 4-4h17a4 4 0 0 1 4 4V11h-25z" className="fill-ink" />
        <path d="M9 17h14" className="stroke-action" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M9 23.5h8" className="stroke-control" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {site.name}
    </span>
  );
}
