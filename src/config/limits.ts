/** Limits used by both the screens and the server. */
export const limits = {
  /** Longest ingredient list we accept, in characters. */
  labelText: 5000,
  /** Most unknown names we store from one label. */
  unknownPerLabel: 40,
  photo: {
    /** The phone makes a photo smaller before sending: longest side in pixels. */
    side: 2000,
    /** Largest photo the server accepts. */
    bytes: 4_000_000,
    /** Longest time a shopper waits for a photo, backup models included. */
    seconds: 40,
  },
  /**
   * Photos that shoppers may send in a day. An admin can change the first two
   * on the usage page. These numbers count until then.
   */
  photosPerDay: { visitor: 20, site: 300, most: 100_000 },
  /**
   * Many phones can share one internet address, above all in India. So an
   * address may send as many photos as this number of visitors.
   */
  visitorsPerAddress: 5,
  /** After so many lists in a day from one address, we note no more unknown words. */
  listsPerAddress: 100,
  /**
   * Searches for unknown ingredients in official sources. An admin can change the
   * number for a day, and it counts only searches that ask the AI.
   */
  searches: {
    perDay: 50,
    /** Searches that one list, and one address in a day, may start. */
    perList: 10,
    perAddress: 40,
    /** Longest time for all searches of one list. The hosting stops us after 60. */
    seconds: 50,
  },
  /** Longest time we wait for an AI answer. */
  aiSeconds: 30,
  /** Characters that an admin may write in the prompt. Each one costs money with every photo. */
  prompt: 4000,
  /** What staff may write in one record. */
  record: { name: 120, text: 600, names: 40, sources: 10, sourceText: 300, url: 500 },
  /** Characters in a staff password. */
  password: { min: 12, max: 128 },
  /** Tries with a sign-up code, counted for the whole site. */
  signUp: { max: 10, minutes: 15 },
} as const;
