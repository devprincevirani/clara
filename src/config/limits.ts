/** Limits used by both the screens and the server. */
export const limits = {
  /** Longest ingredient list we accept, in characters. */
  labelText: 5000,
  /** Most unknown names we store from one label. */
  unknownPerLabel: 40,
  /** Longest time we wait for an AI answer. */
  aiSeconds: 30,
  /** Characters in a staff password. */
  password: { min: 12, max: 128 },
  /** Tries with a sign-up code, counted for the whole site. */
  signUp: { max: 10, minutes: 15 },
} as const;
