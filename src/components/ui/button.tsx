import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const buttonStyles = cva(
  [
    "inline-flex min-h-touch items-center justify-center gap-2.5 rounded-control px-5 py-2.5",
    "text-center font-bold leading-tight transition duration-150 ease-out-soft active:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-action text-on-action hover:bg-action-strong active:bg-action-strong",
        secondary:
          "text-ink ring-2 ring-inset ring-current hover:bg-control/16 active:bg-control/16",
      },
      size: {
        normal: "",
        large: "min-h-14 px-6.5 text-[1.1875rem]",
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
