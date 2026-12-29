import type { ResultItem } from "@/features/ingredients/result";

/** A piece of the label. With an item, the piece can be tapped. */
export type Segment = { text: string; item: ResultItem | null };

/**
 * Cuts the original text of an item into pieces, so that each ingredient in it
 * can be tapped. Joined together, the pieces are always the original text.
 */
export function labelSegments(item: ResultItem): Segment[] {
  if (item.parts.length === 0) return [{ text: item.text, item }];

  const targets: { text: string; pieces: Segment[] }[] = item.parts.map(
    (part) => ({ text: part.text, pieces: labelSegments(part) }),
  );
  // A group is only a heading. Other items can be tapped themselves too.
  if (item.status !== "group") {
    targets.unshift({ text: item.name, pieces: [{ text: item.name, item }] });
  }

  const segments: Segment[] = [];
  let position = 0;
  for (const { text, pieces } of targets) {
    const start = item.text.indexOf(text, position);
    if (start < 0 || !text) continue;
    if (start > position) {
      segments.push({ text: item.text.slice(position, start), item: null });
    }
    segments.push(...pieces);
    position = start + text.length;
  }
  if (position < item.text.length) {
    segments.push({ text: item.text.slice(position), item: null });
  }
  return segments;
}

/** A piece with the punctuation that must stay on the same line. */
export type LabelRun = Segment & { before: string; after: string };

/**
 * Puts the whole list in one row of pieces. A bracket or comma next to a word
 * you can tap moves to that word, so a line never ends with a lonely "(".
 */
export function labelRuns(items: ResultItem[]): LabelRun[] {
  const runs: LabelRun[] = items
    .flatMap((item, index) => [
      ...(index > 0 ? [{ text: ", ", item: null }] : []),
      ...labelSegments(item),
    ])
    .map((segment) => ({ ...segment, before: "", after: "" }));

  runs.forEach((run, index) => {
    if (!run.item) return;
    const previous = runs[index - 1];
    const next = runs[index + 1];
    if (previous && !previous.item) {
      run.before = /[([{]+$/.exec(previous.text)?.[0] ?? "";
      previous.text = previous.text.slice(
        0,
        previous.text.length - run.before.length,
      );
    }
    if (next && !next.item) {
      run.after = /^[)\]},.;]+/.exec(next.text)?.[0] ?? "";
      next.text = next.text.slice(run.after.length);
    }
  });
  return runs.filter((run) => run.item || run.text);
}
