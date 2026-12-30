/** Replaces one name in the list, also when it is spread over two lines. */
export function replaceName(text: string, from: string, to: string) {
  const words = from
    .split(/\s+/)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text.replace(new RegExp(words.join("\\s+")), () => to);
}
