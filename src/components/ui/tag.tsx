import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

const tagStyles = cva(
  "inline-block rounded-md px-2.25 py-0.5 text-[0.9375rem] font-semibold leading-normal",
  {
    variants: {
      tone: {
        info: "bg-tag text-tag-ink",
        /** A state that is on, for example "Reads photos". */
        strong: "bg-ink text-paper",
        /** Allergens and things to check only. */
        notice: "bg-notice text-notice-ink ring-1 ring-inset ring-notice-line",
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
