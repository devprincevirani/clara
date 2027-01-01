/**
 * How to write US dollars. Small sums keep two digits that say something, so
 * $0.0007 never becomes $0.00.
 */
export function dollars(value: number) {
  const isSmall = value > 0 && value < 0.1;
  return {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: isSmall ? Math.min(1 - Math.floor(Math.log10(value)), 12) : 2,
  } as const;
}

/** A price as it stands in a form: "0.30", and "0.075" when it needs more. */
export function priceText(price: number) {
  const short = price.toFixed(2);
  return Number(short) === price ? short : String(price);
}
