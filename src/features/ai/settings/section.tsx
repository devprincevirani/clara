import type { ReactNode } from "react";

type SectionProps = { title: string; intro?: ReactNode; children: ReactNode };

/** A titled part of the AI settings screens. */
export function Section({ title, intro, children }: SectionProps) {
  return (
    <section>
      <h2 className="text-2xl font-bold">{title}</h2>
      {intro ? <p className="mt-2 max-w-prose text-ink-soft">{intro}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}
