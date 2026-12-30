import { Camera } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { PhotoButton } from "../photo/photo-button";
import { useScan } from "../photo/scan-provider";
import { usePhotoDrop } from "../photo/use-photo-drop";

/** Always in reach at the bottom: the next label is one tap away. */
export function ScanAgain({ readers }: { readers: string[] }) {
  const t = useTranslations("result");
  const photo = useTranslations("photo");
  const format = useFormatter();
  const { read } = useScan();
  usePhotoDrop(read);

  const privacy = photo("privacy", {
    names: format.list(readers, { type: "disjunction" }),
  });

  return (
    <>
      {/* A small screen has no room for this in the bar. */}
      <Container className="pb-6 sm:hidden">
        <p className="text-base text-ink-soft">{privacy}</p>
      </Container>
      <div
        data-bottom-bar
        className="sticky bottom-0 z-10 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
      >
        <Container className="flex items-center gap-6 py-3">
          <PhotoButton camera size="large" onPhoto={read} className="w-full sm:w-auto">
            <Camera aria-hidden className="size-6" />
            {t("another")}
          </PhotoButton>
          <p className="hidden text-base text-ink-soft sm:block">{privacy}</p>
        </Container>
      </div>
    </>
  );
}
