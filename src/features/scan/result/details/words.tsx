import { Dialog } from "radix-ui";
import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { site } from "@/config/site";
import { factsOf, warningOf } from "@/features/ingredients/facts";
import type { IngredientDetails, ResultItem } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { AllergenPicture } from "@/features/pictures/allergen-picture";
import { mainJob } from "@/features/pictures/main-job";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useMedia } from "@/lib/use-media";
import { usePercent } from "../item-title";
import { CheckedStatus } from "../record-source";
import { useResult } from "../result-context";
import styles from "./details.module.css";
import { canShow, Job } from "./job";
import { LookingUp } from "./looking-up";
import { Fact, Said } from "./said";
import { Sources } from "./sources";
import { hasAdvice, Limits, Warnings } from "./warnings";

/** The name is as large as its longest word allows. */
function Name({ name }: { name: string }) {
  const { name: short, otherName } = splitName(name);
  const words = short.split(/[\s-]+/);
  const longest = Math.max(4, ...words.map((word) => word.length));

  return (
    <Dialog.Title
      className={styles.name}
      style={{ "--longest": longest } as CSSProperties}
      data-long={short.length > 40 ? "very" : words.length > 1 || undefined}
    >
      {short}
      {otherName ? <span> {otherName}</span> : null}
    </Dialog.Title>
  );
}

function Allergens({ item, known }: { item: ResultItem; known: boolean }) {
  const t = useTranslations("details");
  const always = useTranslations("result.allergens");
  const groupName = useTranslations("allergenGroups");
  const format = useFormatter();

  return (
    <section className={styles.allergen}>
      <div>
        <AllergenPicture group={item.allergens[0]!} />
      </div>
      <div>
        <h3>
          <small>{t("allergen")}</small>{" "}
          {format.list(item.allergens.map((group) => groupName(group)), { type: "unit" })}
        </h3>
        {known ? null : <p>{t("nameSaysAllergen")}</p>}
        <p>{always("always")}</p>
      </div>
    </section>
  );
}

type RecordFactsProps = {
  item: ResultItem;
  record: IngredientDetails;
  /** False when the warnings already stand below the name. */
  warnings: boolean;
};

/** What our record says. Every sentence comes from the database. */
function RecordFacts({ item, record, warnings }: RecordFactsProps) {
  const t = useTranslations("details");
  const tags = useTranslations("result.tags");
  const jobName = useTranslations("additiveClasses");
  const format = useFormatter();
  const names = (jobs: IngredientDetails["functionalClasses"]) =>
    format.list(jobs.map((job) => jobName(job).toLowerCase()));
  const jobs = record.functionalClasses;
  const main = shownJob(item, record);
  const others = jobs.filter((job) => job !== main);
  const [what] = factsOf(record, "WHAT");
  const [why] = factsOf(record, "WHY");

  return (
    <>
      {what ? (
        <Fact title={t("whatItIs")}>
          <Said fact={what} />
        </Fact>
      ) : null}
      {/* When the job is only words, this sentence already stands there. */}
      {why && !(main && !canShow(main, record)) ? (
        <Fact title={t("whyUsed")}>
          <Said fact={why} />
        </Fact>
      ) : null}
      {warnings ? <Warnings record={record} /> : null}
      <Limits record={record} />
      {main && others.length > 0 ? (
        <Fact title={t("otherJobs")}>{capital(names(others))}</Fact>
      ) : null}
      {!main && jobs.length > 1 ? (
        <Fact title={t("jobs")}>{t("jobsUnclear", { jobs: capital(names(jobs)) })}</Fact>
      ) : null}
      {record.isAddedSugar ? (
        <Fact title={tags("addedSugar")}>
          {t("addedSugar")}
          <small>{t("sugarAmount")}</small>
        </Fact>
      ) : null}
    </>
  );
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The job to show. Not one that the label names but our record does not. */
function shownJob(item: ResultItem, { functionalClasses }: IngredientDetails) {
  const onLabel = item.labelClass;
  const job = mainJob(
    functionalClasses,
    onLabel && functionalClasses.includes(onLabel) ? onLabel : null,
  );
  return onLabel && job !== onLabel && functionalClasses.length > 1 ? null : job;
}

/** What to do about a name that we do not know for sure. */
function NotKnown({ item, onCorrect }: Pick<WordsProps, "item" | "onCorrect">) {
  const t = useTranslations("details");
  const jobName = useTranslations("additiveClasses");
  const format = useFormatter();
  const { result } = useResult();
  const names = item.ingredientIds.flatMap(
    (id) => result.details[id]?.displayName ?? [],
  );

  if (item.status === "suggestion") {
    return (
      <section className={cn(styles.message, styles.look)}>
        <h3>{t("suggestionTitle")}</h3>
        <p>{t("suggestionBody")}</p>
        {names.map((name) => (
          <Button key={name} size="large" onClick={() => onCorrect(item, name)}>
            {t("useSuggestion", { name })}
          </Button>
        ))}
        <FixList />
      </section>
    );
  }
  if (item.status === "conflict") {
    return (
      <section className={cn(styles.message, styles.look)}>
        <h3>{t("conflictTitle")}</h3>
        <p>{t("conflictBody", { names: format.list(names) })}</p>
        <FixList />
      </section>
    );
  }
  if (item.status === "looking") return <LookingUp item={item} />;
  return (
    <section className={styles.message}>
      <h3>{t("unknownTitle")}</h3>
      <p>
        {t(
          item.status === "group"
            ? "classOnlyBody"
            : item.searched
              ? "nothingFoundBody"
              : "unknownBody",
        )}
      </p>
      {item.labelClass && item.status !== "group" ? (
        <p>{t("labelJob", { job: jobName(item.labelClass).toLowerCase() })}</p>
      ) : null}
      {item.allergens.length === 0 ? <p>{t("couldBeAllergen")}</p> : null}
    </section>
  );
}

function FixList() {
  const t = useTranslations("result");
  return (
    <Button asChild variant="secondary" size="large">
      {/* The open details have their own place in the history. The page takes it. */}
      <Link href={site.links.check} replace>
        {t("fix")}
      </Link>
    </Button>
  );
}

type WordsProps = {
  item: ResultItem;
  /** Comes in from the side, after a step from another ingredient. */
  moves: boolean;
  onCorrect: (item: ResultItem, name: string) => void;
};

/** The white side: all that we know, and where it comes from. */
export function Words({ item, moves, onCorrect }: WordsProps) {
  const t = useTranslations("details");
  const tags = useTranslations("result.tags");
  const { nameOf, recordOf } = useResult();
  const record = recordOf(item);
  const format = useFormatter();
  const percent = usePercent()(item);
  const job = record && shownJob(item, record);
  const wide = useMedia("(min-width: 64rem)", true);

  return (
    <article className={cn("day", styles.words)} data-moves={moves || undefined}>
      <div className={styles.tags}>
        {record?.kind === "ADDITIVE" ? <Tag>{tags("additive")}</Tag> : null}
        {record?.isAddedSugar ? <Tag>{tags("addedSugar")}</Tag> : null}
        {record?.insNumber ? <Tag>{tags("ins", { number: record.insNumber })}</Tag> : null}
        {record?.status === "UNVERIFIED" ? (
          <Tag>{record.foundByAi ? tags("foundByAi") : t("notCheckedShort")}</Tag>
        ) : null}
        {item.status === "suggestion" || item.status === "conflict" ? (
          <Tag tone="notice">{tags("check")}</Tag>
        ) : null}
      </div>
      <Name name={nameOf(item)} />
      {item.allergens.length > 0 ? <Allergens item={item} known={Boolean(record)} /> : null}
      {/* On a phone the end of the page is far away, so these come first. */}
      {record && !wide && warningOf(record) ? (
        <dl>
          <Warnings record={record} />
        </dl>
      ) : null}
      {record ? null : <NotKnown item={item} onCorrect={onCorrect} />}
      {record && job ? <Job job={job} record={record} /> : null}
      <dl>
        {record ? <RecordFacts item={item} record={record} warnings={wide} /> : null}
        <Fact title={t("onLabel")} className={percent ? styles.amount : undefined}>
          {percent ? <strong>{percent.share}</strong> : null}
          <span>“{item.text}”</span>
        </Fact>
        {/* When every sentence has its own source, they already stand there. */}
        {record?.facts.some(({ source }) => !source) ? (
          <Fact title={t("sources")}>
            <Sources sources={record.sources} />
          </Fact>
        ) : null}
        {record?.lookedIn ? (
          <Fact title={t("lookedIn")}>{format.list(record.lookedIn)}</Fact>
        ) : null}
      </dl>
      {record ? (
        <div className={styles.checked}>
          <p>
            <CheckedStatus record={record} />
          </p>
          {record.foundByAi && item.allergens.length === 0 ? (
            <p>{t("couldBeAllergen")}</p>
          ) : null}
          {hasAdvice(record) ? <p>{t("noAdvice")}</p> : null}
        </div>
      ) : null}
    </article>
  );
}
