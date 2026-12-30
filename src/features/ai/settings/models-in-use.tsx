import { useTranslations } from "next-intl";
import { SubmitButton } from "@/components/ui/submit-button";
import { makeMain, stopUsing } from "../actions";
import type { listRoute } from "../repository";
import { Section } from "./section";

type ModelsInUseProps = { route: Awaited<ReturnType<typeof listRoute>> };

/** The main model and its backups, in the order in which Clara asks them. */
export function ModelsInUse({ route }: ModelsInUseProps) {
  const t = useTranslations("staff.ai.inUse");

  if (route.length === 0) {
    return (
      <Section title={t("title")}>
        <p className="rounded-control bg-surface p-4">{t("empty")}</p>
      </Section>
    );
  }
  return (
    <Section title={t("title")} intro={t("intro")}>
      <ol className="divide-y divide-line border-y border-line">
        {route.map(({ model }, index) => (
          <li
            key={model.id}
            className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4"
          >
            <div className="min-w-0 flex-1 basis-56">
              <p className="font-semibold">
                {index === 0 ? t("main") : t("backup", { number: index })}
              </p>
              <p>{model.modelId}</p>
              <p className="text-base text-ink-soft">{model.platform.name}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {index > 0 ? (
                <form action={makeMain.bind(null, model.id)}>
                  <SubmitButton variant="secondary">{t("makeMain")}</SubmitButton>
                </form>
              ) : null}
              <form action={stopUsing.bind(null, model.id)}>
                <SubmitButton variant="secondary">{t("stop")}</SubmitButton>
              </form>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
