import type { AdditiveClass } from "@/config/additive-classes";

/** Jobs that we can show, not only describe. */
export const jobsWithDemo = ["emulsifier", "raising-agent", "colour"] as const;
export type JobWithDemo = (typeof jobsWithDemo)[number];

/**
 * The job to show first. The label knows best. Otherwise it is the only job
 * of the record, or one that we can show. With several other jobs we do not
 * choose, because the label does not say which one it is.
 */
export function mainJob(
  jobs: AdditiveClass[],
  labelClass: AdditiveClass | null,
): AdditiveClass | null {
  if (labelClass) return labelClass;
  if (jobs.length === 1) return jobs[0]!;
  return jobsWithDemo.find((job) => jobs.includes(job)) ?? null;
}
