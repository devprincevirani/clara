"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useReady } from "@/lib/use-ready";

type FoldProps = { title: string; className?: string; children: ReactNode };

/**
 * On a phone a title that opens the text below it. On a wide screen there is
 * room, so both are always there.
 */
export function Fold({ title, className, children }: FoldProps) {
  const [open, setOpen] = useState(false);
  const text = useId();
  const ready = useReady();

  return (
    <div className={className}>
      <h2 className="text-heading">
        <span className="max-lg:hidden">{title}</span>
        <button
          type="button"
          disabled={!ready}
          aria-expanded={open}
          aria-controls={text}
          onClick={() => setOpen(!open)}
          className="flex min-h-14 w-full items-center justify-between gap-4 border-y border-line text-left lg:hidden"
        >
          {title}
          <ChevronDown
            aria-hidden
            className={cn("size-6 shrink-0 transition-transform", open && "rotate-180")}
          />
        </button>
      </h2>
      <div id={text} className={cn("lg:contents", !open && "max-lg:hidden")}>
        {children}
      </div>
    </div>
  );
}
