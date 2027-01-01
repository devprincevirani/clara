import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { StaffRole } from "@/generated/prisma/enums";
import { signOut } from "./actions";
import { staffLinkStyles } from "./staff-link-styles";
import { StaffPopover } from "./staff-popover";

type AccountProps = { name: string; role: StaffRole };

/** Who is signed in, and the way out. Behind one button, so nobody signs out by accident. */
export function Account({ name, role }: AccountProps) {
  const t = useTranslations("staff.header");
  const roles = useTranslations("staff.signUp.roles");

  return (
    <StaffPopover
      label={t("account")}
      button={
        <button type="button" className={`${staffLinkStyles} gap-1.5 font-bold`}>
          {t("account")}
          <ChevronDown aria-hidden strokeWidth={2.6} className="size-5" />
        </button>
      }
    >
      <p className="text-xl font-extrabold leading-tight wrap-anywhere">{name}</p>
      <p className="mt-1 text-ink-soft">{roles(role)}</p>
      <form action={signOut} className="mt-4">
        <Button type="submit" variant="secondary" className="w-full">
          {t("signOut")}
        </Button>
      </form>
    </StaffPopover>
  );
}
