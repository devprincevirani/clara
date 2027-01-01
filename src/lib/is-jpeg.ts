/** Looks at the file itself, because its name and type can say anything. */
export const isJpeg = (data: Uint8Array) =>
  data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
