import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { labelRuns } from "../label-segments";
import { useResult } from "./result-context";

const lineByStatus = {
  matched: "decoration-solid decoration-action",
  group: "decoration-dotted decoration-ink-soft",
  unknown: "decoration-dotted decoration-ink-soft",
  suggestion: "bg-notice decoration-dashed decoration-notice-line",
  conflict: "bg-notice decoration-dashed decoration-notice-line",
};

/**
 * The ingredient list as it stands on the pack, with words you can tap. With
 * "intro" the words get their line one after another.
 */
export function LabelPanel({ intro = false }: { intro?: boolean }) {
  const t = useTranslations("result.label");
  const { result, open, selected } = useResult();

  return (
    <div className="overflow-hidden rounded-panel border-2 border-ink bg-paper shadow-panel">
      <p className="bg-ink px-4 py-2 font-bold uppercase tracking-[0.08em] text-paper sm:px-5">
        {t("heading")}
      </p>
      <div className="px-4 py-2 sm:px-5 sm:py-3">
        {/* Each line is as tall as a finger needs. A mouse needs less. */}
        <p className="leading-[2.75rem] pointer-fine:leading-[2.25rem] wrap-anywhere">
          {labelRuns(result.items).map(({ item, before, text, after }, index) =>
            item ? (
              <span key={index} className="whitespace-nowrap">
                {before}
                <button
                  type="button"
                  data-opens-details
                  aria-current={selected?.key === item.key || undefined}
                  onClick={() => open(item)}
                  style={intro ? { animationDelay: `${300 + index * 45}ms` } : undefined}
                  className={cn(
                    "cursor-pointer rounded-sm whitespace-normal text-left underline decoration-2 underline-offset-[6px] transition-colors hover:text-action",
                    lineByStatus[item.status],
                    item.allergens.length > 0 && "font-bold",
                    selected?.key === item.key && "bg-tint text-action-strong",
                    intro && "animate-underline",
                  )}
                >
                  {text}
                </button>
                {after}
              </span>
            ) : (
              <span key={index}>{text}</span>
            ),
          )}
        </p>
        {result.statements.length > 0 ? (
          <div className="mt-2 space-y-1 border-t-2 border-ink py-3 font-semibold">
            {result.statements.map(({ text }, index) => (
              <p key={index}>{text}</p>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
