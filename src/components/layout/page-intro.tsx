import type { ReactNode } from "react";
import { Container } from "./container";

type PageIntroProps = {
  title: string;
  body: string;
  children?: ReactNode;
};

/** The opening block of a page: heading, one paragraph and an action. */
export function PageIntro({ title, body, children }: PageIntroProps) {
  return (
    <Container className="py-14 sm:py-20 lg:py-28">
      <h1 className="max-w-3xl text-title font-bold">{title}</h1>
      <p className="mt-5 max-w-xl text-xl text-ink-soft">{body}</p>
      {children ? <div className="mt-9">{children}</div> : null}
    </Container>
  );
}
