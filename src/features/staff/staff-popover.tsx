"use client";

import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { useReady } from "@/lib/use-ready";
import styles from "./staff-popover.module.css";

type StaffPopoverProps = {
  /** The button. Its look comes with it. */
  button: ReactNode;
  /** The name of the small window, for a screen reader. */
  label: string;
  side?: "top" | "bottom";
  children: ReactNode;
};

/** A small window beside its button. Escape or a tap anywhere else closes it. */
export function StaffPopover({ button, label, side = "bottom", children }: StaffPopoverProps) {
  const ready = useReady();
  return (
    <Popover.Root>
      <Popover.Trigger asChild disabled={!ready}>
        {button}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          side={side}
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className={`day ${styles.window}`}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
