"use client";

import { AlertDialog } from "radix-ui";
import { Button } from "./button";
import { SubmitButton } from "./submit-button";

type ConfirmButtonProps = {
  label: string;
  title: string;
  body: string;
  cancel: string;
  action: () => Promise<void>;
};

/** For actions that cannot be undone. Asks once more before it starts. */
export function ConfirmButton({ label, title, body, cancel, action }: ConfirmButtonProps) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <Button variant="secondary">{label}</Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-night/72" />
        <AlertDialog.Content className="day fixed inset-x-gutter top-1/2 z-50 mx-auto max-w-140 -translate-y-1/2 rounded-panel p-6 sm:p-10">
          <AlertDialog.Title className="text-heading wrap-anywhere">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3 text-lg">
            {body}
          </AlertDialog.Description>
          <form action={action} className="mt-7 flex flex-wrap gap-3">
            <SubmitButton className="max-sm:w-full">{label}</SubmitButton>
            <AlertDialog.Cancel asChild>
              <Button variant="secondary" className="max-sm:w-full">
                {cancel}
              </Button>
            </AlertDialog.Cancel>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
