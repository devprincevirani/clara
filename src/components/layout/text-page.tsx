import type { ReactNode } from "react";
import type { PhotoName } from "@/config/pictures";
import { Container } from "./container";
import { PageIntro } from "./page-intro";

export type TextPart = { id: string; title: string; text: ReactNode };

type TextPageProps = {
  title: string;
  intro: string;
  photo: PhotoName;
  parts: TextPart[];
  /**
   * The name of a list with links to the parts, for a page where people look
   * for one answer.
   */
  contents?: string;
  /** The last line of the page. */
  end: ReactNode;
};

/** A page to read: a food photo first, then each part with large words beside it. */
export function TextPage({
  title,
  intro,
  photo,
  parts,
  contents,
  end,
}: TextPageProps) {
  return (
    <>
      <PageIntro short title={title} body={intro} photo={photo}>
        {contents ? (
          <nav aria-label={contents}>
            <ul className="grid gap-x-8 sm:w-fit sm:grid-cols-[auto_auto]">
              {parts.map((part) => (
                <li key={part.id}>
                  <a
                    href={`#${part.id}`}
                    className="inline-flex min-h-touch items-center py-1 text-xl leading-tight font-bold underline underline-offset-4"
                  >
                    {part.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </PageIntro>
      <div className="day py-16 lg:py-28">
        <Container className="space-y-14 lg:space-y-24">
          {parts.map((part) => (
            <section
              key={part.id}
              id={part.id}
              aria-labelledby={`${part.id}-title`}
              className="grid scroll-mt-8 items-start gap-x-[5vw] gap-y-4 lg:grid-cols-2"
            >
              <h2
                id={`${part.id}-title`}
                className="text-[clamp(2.25rem,4.4vw,4.5rem)] leading-[0.98]"
              >
                {part.title}
              </h2>
              <div className="max-w-2xl space-y-4 text-xl text-ink-soft lg:pt-1.5">
                {part.text}
              </div>
            </section>
          ))}
          <div className="grid gap-x-[5vw] lg:grid-cols-2">
            <div className="text-ink-soft lg:col-start-2">{end}</div>
          </div>
        </Container>
      </div>
    </>
  );
}
