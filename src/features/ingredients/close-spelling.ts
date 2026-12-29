/** True when one added, missing, wrong or swapped letter separates two words. */
export function isOneEditAway(a: string, b: string): boolean {
  if (a === b) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (long.length - short.length > 1) return false;

  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;

  if (short.length < long.length) return short.slice(i) === long.slice(i + 1);

  const wrongLetter = short.slice(i + 1) === long.slice(i + 1);
  const swapped =
    short[i] === long[i + 1] &&
    short[i + 1] === long[i] &&
    short.slice(i + 2) === long.slice(i + 2);
  return wrongLetter || swapped;
}

/** Short words such as "malt" and "salt" are too easy to mix up. */
const shortestWord = 5;

/**
 * Tells whether two normalized names are probably the same with a typing or
 * reading mistake. Each word may have one mistake, and spaces may be missing.
 */
export function isCloseSpelling(a: string, b: string): boolean {
  if (a === b) return false;

  const wordsA = a.split(" ");
  const wordsB = b.split(" ");
  if (wordsA.length === wordsB.length) {
    return wordsA.every((word, index) => {
      const other = wordsB[index]!;
      return (
        word === other ||
        (Math.min(word.length, other.length) >= shortestWord &&
          isOneEditAway(word, other))
      );
    });
  }

  const joinedA = wordsA.join("");
  const joinedB = wordsB.join("");
  return (
    Math.min(joinedA.length, joinedB.length) >= 8 &&
    (joinedA === joinedB || isOneEditAway(joinedA, joinedB))
  );
}
