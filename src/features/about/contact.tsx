import { useTranslations } from "next-intl";
import { contact } from "@/config/contact";

type ContactProps = {
  /** Also says why somebody would write. */
  withQuestion?: boolean;
};

/** Who runs Clara, and where to write to. */
export function Contact({ withQuestion = false }: ContactProps) {
  const t = useTranslations("about.who");

  return (
    <>
      {contact.company ? <p>{t("company", { company: contact.company })}</p> : null}
      {withQuestion ? <p>{t("contact")}</p> : null}
      <p>
        <a
          href={`mailto:${contact.email}`}
          className="inline-flex min-h-touch items-center font-bold text-action underline underline-offset-4 wrap-anywhere"
        >
          {contact.email}
        </a>
      </p>
    </>
  );
}

/** The day the privacy page or the terms last changed. */
export const rulesChangedOn = new Date(contact.rulesChangedOn);
