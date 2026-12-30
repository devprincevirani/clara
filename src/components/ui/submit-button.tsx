"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";
import { Button } from "./button";

type SubmitButtonProps = ComponentProps<typeof Button> & {
  /** Shown while the form is being sent. */
  pending?: ReactNode;
};

/** A button that shows that work is going on, and cannot be pressed twice. */
export function SubmitButton({
  pending,
  children,
  className,
  ...props
}: SubmitButtonProps) {
  const status = useFormStatus();
  return (
    <Button
      type="submit"
      // Not "disabled", because then the keyboard would lose its place.
      aria-disabled={status.pending || undefined}
      onClick={(event) => status.pending && event.preventDefault()}
      className={cn(status.pending && "cursor-default opacity-60", className)}
      {...props}
    >
      <span aria-live="polite">
        {status.pending && pending ? pending : children}
      </span>
    </Button>
  );
}
