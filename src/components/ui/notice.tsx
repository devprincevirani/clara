import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

type NoticeProps = { title: string; children: ReactNode };

/** For allergens and cautions only. The icon always has words beside it. */
export function Notice({ title, children }: NoticeProps) {
  return (
    <section className="rounded-panel border border-notice-line bg-notice p-5 text-notice-ink sm:p-6">
      <h2 className="flex items-center gap-2.5 text-2xl font-bold">
        <TriangleAlert aria-hidden className="size-6 shrink-0" />
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
