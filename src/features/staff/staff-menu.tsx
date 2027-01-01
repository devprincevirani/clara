"use client";

import { Dialog } from "radix-ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useReady } from "@/lib/use-ready";
import { StaffLink } from "./staff-link";
import { staffLinkStyles } from "./staff-link-styles";

type StaffMenuProps = {
  links: { href: string; label: string }[];
  /** Texts from the server, so that the browser gets no others. */
  menu: string;
  close: string;
};

/**
 * The places that not everybody may open. In a row when there is room, and
 * behind one button on a phone. There they are large, for the thumb.
 */
export function StaffMenu({ links, menu, close }: StaffMenuProps) {
  const path = usePathname();
  const ready = useReady();
  const [open, setOpen] = useState(false);

  return (
    <>
      <nav aria-label={menu} className="hidden items-center gap-x-5.5 sm:flex">
        {links.map(({ href, label }) => (
          <StaffLink key={href} href={href}>
            {label}
          </StaffLink>
        ))}
      </nav>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger disabled={!ready} className={`${staffLinkStyles} sm:hidden`}>
          {menu}
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-night/72 sm:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="day fixed inset-x-0 top-0 z-50 max-h-dvh overflow-y-auto pb-3 shadow-panel sm:hidden"
          >
            <div className="flex min-h-16 items-center justify-between px-gutter">
              <Dialog.Title className="text-[1.4375rem] min-[23.75rem]:text-[1.75rem]">
                {menu}
              </Dialog.Title>
              <Dialog.Close className={`${staffLinkStyles} font-semibold`}>{close}</Dialog.Close>
            </div>
            <nav aria-label={menu}>
              {links.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="flex min-h-18 items-center border-t-2 border-ink px-gutter text-[2.625rem] font-extrabold leading-none tracking-tight decoration-4 underline-offset-[0.18em] [font-stretch:78%] hover:underline focus-visible:-outline-offset-6 aria-[current]:underline"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
