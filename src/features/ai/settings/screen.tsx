import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";

type ScreenProps = {
  title: string;
  intro?: string;
  back?: { href: string; label: string };
  children: ReactNode;
};

/** The frame of an AI settings screen: a way back, a title and the content. */
export function Screen({ title, intro, back, children }: ScreenProps) {
  return (
    <Container className="py-8 sm:py-12">
      {back ? (
        <Link
          href={back.href}
          className="mb-2 inline-flex min-h-touch items-center gap-2 font-semibold text-action underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden className="size-5" />
          {back.label}
        </Link>
      ) : null}
      <h1 className="text-title font-bold">{title}</h1>
      {intro ? <p className="mt-4 max-w-prose text-xl text-ink-soft">{intro}</p> : null}
      <div className="mt-10 max-w-3xl space-y-12">{children}</div>
    </Container>
  );
}
