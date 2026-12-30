/** Adds the value to the list, or takes it away when it is there. */
export const toggle = <Value>(list: Value[], value: Value) =>
  list.includes(value) ? list.filter((other) => other !== value) : [...list, value];
