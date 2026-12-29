/**
 * Clara explains ingredients. It never gives a verdict on a product, so these
 * words are not allowed in interface text or ingredient records.
 */
export const verdictWords =
  /\b(safe|unsafe|good|bad|healthy|unhealthy|harmful|toxic|dangerous)\b/i;
