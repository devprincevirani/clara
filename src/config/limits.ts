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
  /** Longest time we wait for an AI answer. */
  aiSeconds: 30,
  /** What staff may write in one record. */
  record: { name: 120, text: 600, names: 40, sources: 10, sourceText: 300, url: 500 },
  /** Characters in a staff password. */
  password: { min: 12, max: 128 },
  /** Tries with a sign-up code, counted for the whole site. */
  signUp: { max: 10, minutes: 15 },
} as const;
