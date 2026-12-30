/** Enough to help while somebody types. The server decides. */
export const looksLikeEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim());
