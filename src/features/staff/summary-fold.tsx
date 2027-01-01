import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import styles from "./summary-fold.module.css";

type SummaryFoldProps = {
  title: string;
  /** How deep the title stands in the page. */
  heading?: "h2" | "h3" | "h4";
  /** One line that says what is inside, or what is set now. */
  now: ReactNode;
  className?: string;
  children: ReactNode;
};

/** A part of a page that opens when somebody needs it. Closed, it still says the most important. */
export function SummaryFold({
  title,
  heading: Heading = "h2",
  now,
  className,
  children,
}: SummaryFoldProps) {
  return (
    <details className={cn(styles.fold, className)}>
      <summary>
        <Heading>{title}</Heading>
        <span>{now}</span>
        <ChevronDown aria-hidden strokeWidth={2.4} />
      </summary>
      {children}
    </details>
  );
}
