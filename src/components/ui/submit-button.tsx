"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./button";

type SubmitButtonProps = ComponentProps<typeof Button> & {
  /** Shown while the form is being sent. */
  pending?: ReactNode;
};

/** A button that shows that work is going on, and cannot be pressed twice. */
export function SubmitButton({ pending, children, ...props }: SubmitButtonProps) {
  const status = useFormStatus();
  return (
    <Button type="submit" disabled={status.pending} {...props}>
      <span aria-live="polite">
        {status.pending && pending ? pending : children}
      </span>
    </Button>
  );
}
