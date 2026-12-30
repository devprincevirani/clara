"use client";

import { useTranslations } from "next-intl";
import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** A password with a button that shows what was typed. */
export function PasswordInput({ className, ...props }: ComponentProps<"input">) {
  const t = useTranslations("staff.password");
  const [shown, setShown] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={shown ? "text" : "password"}
        autoCapitalize="none"
        spellCheck={false}
        className={cn(className, "pr-24")}
      />
      <button
        type="button"
        aria-label={shown ? t("hideLabel") : t("showLabel")}
        aria-controls={props.id}
        onClick={() => setShown(!shown)}
        className="absolute right-1.5 top-1/2 min-h-touch min-w-18 -translate-y-1/2 rounded-md bg-paper font-bold text-action hover:bg-surface"
      >
        {shown ? t("hide") : t("show")}
      </button>
    </div>
  );
}
