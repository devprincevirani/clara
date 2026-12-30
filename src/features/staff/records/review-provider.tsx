"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

/** A step from one record to another. Both pages need it for the movement. */
export type Step = {
  /** The address name of the record that comes. */
  to: string;
  direction: "next" | "previous";
  /** The card that goes away. */
  leaving: ReactNode;
  /** How many were checked before, so that the line grows from there. */
  checked: number;
};

/** What has just happened. The next page says it. */
export type News =
  | { what: "checked"; slug: string; name: string }
  | { what: "saved" | "same"; slug: string };

type Review = {
  step: Step | null;
  setStep: (step: Step | null) => void;
  news: News | null;
  setNews: (news: News | null) => void;
  /** Something is different in the database, so older pages are not true now. */
  hasWritten: () => void;
};

const ReviewContext = createContext<Review | null>(null);

/** Stays while the record pages change, and knows what happened on the last one. */
export function ReviewProvider({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<Step | null>(null);
  const [news, setNews] = useState<News | null>(null);
  const written = useRef(false);
  const router = useRouter();
  const path = usePathname();

  // The Back button shows a page as it was. This makes it load again.
  useEffect(() => {
    if (!written.current) return;
    written.current = false;
    router.refresh();
  }, [path, router]);

  const value = useMemo(
    () => ({
      step,
      setStep,
      news,
      setNews,
      hasWritten: () => {
        written.current = true;
      },
    }),
    [step, news],
  );
  return <ReviewContext value={value}>{children}</ReviewContext>;
}

export function useReview() {
  const review = use(ReviewContext);
  if (!review) throw new Error("The record pages need the ReviewProvider.");
  return review;
}
