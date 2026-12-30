import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const buttonStyles = cva(
  [
    "inline-flex min-h-touch items-center justify-center gap-2 rounded-control px-5 py-2.5",
    "text-center font-semibold transition active:translate-y-px",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-action text-on-action hover:bg-action-strong active:bg-action-strong",
        secondary:
          "border border-control bg-paper text-ink hover:bg-surface active:bg-surface",
      },
      size: {
        normal: "",
        large: "min-h-14 px-7 text-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "normal" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonStyles> & {
    /** Gives the button look to the child element, for example a link. */
    asChild?: boolean;
  };

export function Button({
  asChild = false,
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  const styles = cn(buttonStyles({ variant, size }), className);

  if (asChild) {
    return <Slot.Root className={styles} {...props} />;
  }
  return <button type={type} className={styles} {...props} />;
}
