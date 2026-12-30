import type { ReactNode } from "react";
import { ReviewProvider } from "@/features/staff/records/review-provider";

/** Stays while a person goes from record to record. */
export default function RecordsLayout({ children }: { children: ReactNode }) {
  return <ReviewProvider>{children}</ReviewProvider>;
}
