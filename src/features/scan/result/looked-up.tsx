import { useTranslations } from "next-intl";

type LookedUpProps = { total: number; looking: number; found: number };

/** Tells a screen reader how far the search is. The eye sees it on the tiles. */
export function LookedUp({ total, looking, found }: LookedUpProps) {
  const t = useTranslations("result.looking");
  if (total === 0) return null;
  return (
    <p role="status" className="sr-only">
      {looking > 0 ? t("progress", { looking, total }) : t("done", { found, total })}
    </p>
  );
}
