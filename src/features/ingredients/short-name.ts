/** "Refined wheat flour (maida)" becomes the name and its other name. */
export function splitName(displayName: string) {
  const match = /^(.+?)\s*\((.+)\)$/.exec(displayName);
  return match
    ? { name: match[1]!, otherName: match[2]! }
    : { name: displayName, otherName: null };
}
