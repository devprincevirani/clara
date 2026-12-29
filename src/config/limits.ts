/** Limits used by both the screens and the server. */
export const limits = {
  /** Longest ingredient list we accept, in characters. */
  labelText: 5000,
  /** Most unknown names we store from one label. */
  unknownPerLabel: 40,
} as const;
