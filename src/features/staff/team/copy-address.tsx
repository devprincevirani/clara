"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useReady } from "@/lib/use-ready";

/** Puts the address of the sign-up page where an admin can paste it. */
export function CopyAddress({ address }: { address: string }) {
  const t = useTranslations("staff.team.join");
  const ready = useReady();
  const [said, setSaid] = useState<"copied" | "notCopied" | null>(null);

  async function copy() {
    setSaid(null);
    try {
      await navigator.clipboard.writeText(address);
      setSaid("copied");
    } catch {
      setSaid("notCopied");
    }
  }

  return (
    <>
      <Button size="large" disabled={!ready} onClick={copy} className="max-sm:w-full">
        {t("copy")}
      </Button>
      {/* Always there, so that a screen reader hears every change. */}
      <p aria-live="polite" className="order-1 w-full font-bold empty:hidden">
        {said ? t(said) : null}
      </p>
    </>
  );
}
