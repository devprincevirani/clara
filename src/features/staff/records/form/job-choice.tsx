import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorText } from "@/components/ui/field";
import { additiveClasses, otherClassNames, type AdditiveClass } from "@/config/additive-classes";
import { normalizeName } from "@/features/ingredients/normalize";
import styles from "./form.module.css";
import { toggle } from "./toggle";

type JobChoiceProps = {
  value: AdditiveClass[];
  onChange: (value: AdditiveClass[]) => void;
  error: string | null;
};

/** The 27 jobs of an additive as buttons, with a field that finds one fast. */
export function JobChoice({ value, onChange, error }: JobChoiceProps) {
  const t = useTranslations("staff.recordForm");
  const jobName = useTranslations("additiveClasses");
  const [search, setSearch] = useState("");

  // Also finds what labels write, for example "leavening agent".
  const wanted = normalizeName(search);
  const found = additiveClasses.filter((job) =>
    [jobName(job), ...(otherClassNames[job] ?? [])].some((name) =>
      normalizeName(name).includes(wanted),
    ),
  );

  return (
    <fieldset
      data-wrong={Boolean(error)}
      aria-describedby={error ? "jobs-error" : undefined}
      className={styles.jobs}
    >
      <legend>{t("jobs")}</legend>
      <input
        type="search"
        aria-label={t("findJob")}
        placeholder={t("findJob")}
        value={search}
        autoComplete="off"
        className={styles.input}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          // Enter chooses the only one that is left. It never sends the form.
          event.preventDefault();
          if (found.length !== 1) return;
          onChange(toggle(value, found[0]!));
          setSearch("");
        }}
      />
      <p role="status" className={found.length > 0 ? "sr-only" : styles.hint}>
        {found.length === 0 ? t("noJob") : wanted ? t("jobsFound", { count: found.length }) : null}
      </p>
      <div className={styles.jobList}>
        {found.map((job) => (
          <label key={job}>
            <input
              type="checkbox"
              checked={value.includes(job)}
              onChange={() => onChange(toggle(value, job))}
            />
            {jobName(job)}
          </label>
        ))}
      </div>
      {error ? <ErrorText id="jobs-error">{error}</ErrorText> : null}
    </fieldset>
  );
}
