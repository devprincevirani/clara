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

/** The ingredient list as it stands on the pack, with words you can tap. */
export function LabelPanel() {
  const t = useTranslations("result.label");
  const { result, open } = useResult();

  return (
    <section>
      <h2 className="text-2xl font-bold">{t("title")}</h2>
      <p className="mt-2 text-ink-soft">{t("hint")}</p>
      <div className="mt-4 border-2 border-ink p-4 sm:p-5">
        <p className="font-bold uppercase tracking-wide">{t("heading")}</p>
        {/* Each line is as tall as a finger needs. */}
        <p className="leading-[2.75rem] wrap-anywhere">
          {labelRuns(result.items).map(({ item, before, text, after }, index) =>
            item ? (
              <span key={index} className="whitespace-nowrap">
                {before}
                <button
                  type="button"
                  onClick={() => open(item)}
                  className={cn(
                    "cursor-pointer whitespace-normal text-left underline decoration-2 underline-offset-[6px] transition-colors hover:text-action",
                    lineByStatus[item.status],
                    item.allergens.length > 0 && "font-bold",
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
        {result.statements.map(({ text }, index) => (
          <p key={index} className="mt-2 border-t border-line pt-3">
            {text}
          </p>
        ))}
      </div>
    </section>
  );
}
