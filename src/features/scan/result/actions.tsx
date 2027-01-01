import { Camera, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import { Link } from "@/i18n/navigation";
import { PhotoButton } from "../photo/photo-button";
import { useScan } from "../photo/scan-provider";
import { usePhotoDrop } from "../photo/use-photo-drop";

/** The next label: a photo, or typing when no AI model can read a photo. */
function Another({ readers, large = false }: { readers: PhotoCompany[]; large?: boolean }) {
  const t = useTranslations("result");
  const { read, setTyping } = useScan();
  const className = large ? "w-full" : undefined;
  const size = large ? "large" : "normal";

  if (readers.length === 0) {
    return (
      <Button asChild size={size} className={className}>
        <Link href={site.links.home} onClick={() => setTyping(true)}>
          <Pencil aria-hidden className="size-5" />
          {t("typeAnother")}
        </Link>
      </Button>
    );
  }
  return (
    <PhotoButton camera size={size} className={className} onPhoto={read}>
      <Camera aria-hidden className="size-6" />
      {t("another")}
    </PhotoButton>
  );
}

/** On a computer the next photo can also be dropped on the page or pasted. */
export function PhotoDrop() {
  usePhotoDrop(useScan().read);
  return null;
}

/**
 * Lies over the empty part of the site header. On a wide screen it stays at the
 * top, so the next label is always one tap away.
 */
export function TopActions({ readers }: { readers: PhotoCompany[] }) {
  const t = useTranslations("result");
  return (
    <div className="-mt-16 flex h-16 items-center justify-end gap-6 bg-paper px-gutter lg:sticky lg:top-0 lg:z-5">
      <Link
        href={site.links.check}
        className="inline-flex min-h-touch items-center font-semibold underline decoration-control decoration-2 underline-offset-4 hover:decoration-current"
      >
        {t("fix")}
      </Link>
      <div className="hidden lg:block">
        <Another readers={readers} />
      </div>
    </div>
  );
}

/** The same on a small screen: always in reach of the thumb. */
export function NextLabel({ readers }: { readers: PhotoCompany[] }) {
  return (
    <div
      data-bottom-bar
      className="sticky bottom-0 z-10 bg-paper px-gutter pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <Another readers={readers} large />
    </div>
  );
}
