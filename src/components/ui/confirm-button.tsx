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
        <AlertDialog.Overlay className="fixed inset-0 z-20 bg-ink/45" />
        <AlertDialog.Content className="fixed inset-x-gutter top-1/2 z-30 mx-auto max-w-md -translate-y-1/2 rounded-panel bg-paper p-6">
          <AlertDialog.Title className="text-2xl font-bold leading-tight">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-ink-soft">
            {body}
          </AlertDialog.Description>
          <form action={action} className="mt-6 flex flex-wrap gap-3">
            <SubmitButton>{label}</SubmitButton>
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">{cancel}</Button>
            </AlertDialog.Cancel>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
