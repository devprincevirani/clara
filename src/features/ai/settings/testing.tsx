"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { SubmitButton } from "@/components/ui/submit-button";

/**
 * Tells the styles that a test runs now, see platform.module.css. A test takes
 * as long as the platform needs, so the movement shows no made-up progress.
 */
export function TestingMark() {
  return useFormStatus().pending ? <span hidden data-testing /> : null;
}

type TestButtonProps = {
  action: () => Promise<void>;
  label: string;
  pending: ReactNode;
};

export function TestButton({ action, label, pending }: TestButtonProps) {
  return (
    <form action={action}>
      <TestingMark />
      <SubmitButton variant="secondary" pending={pending}>{label}</SubmitButton>
    </form>
  );
}
