import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

const tagStyles = cva(
  "inline-block rounded-md px-2 py-0.5 text-sm font-semibold leading-snug",
  {
    variants: {
      tone: {
        info: "bg-tint text-action-strong",
        /** Allergens and things to check only. */
        notice: "bg-notice text-notice-ink ring-1 ring-inset ring-notice-line",
        quiet: "bg-surface text-ink-soft ring-1 ring-inset ring-line",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

type TagProps = VariantProps<typeof tagStyles> & { children: ReactNode };

/** One or two words about an ingredient, beside its name. */
export function Tag({ tone, children }: TagProps) {
  return <span className={tagStyles({ tone })}>{children}</span>;
}
