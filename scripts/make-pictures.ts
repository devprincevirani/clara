/**
 * npm run pictures
 * Makes the small food photos in public/pictures from the originals in
 * design/pictures. That folder is not in git, because the originals are large.
 *
 * A new photo: put it in design/pictures/photos, add its square below, and add
 * its source and licence in src/config/pictures.ts.
 */
import { cp, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const from = "design/pictures";
const to = "public/pictures";

/** The best square of each photo: middle x, middle y and size, as parts of the width. */
const squares: Record<string, [number, number, number]> = {
  atta: [0.5, 0.62, 0.62],
  bread: [0.5, 0.36, 0.4],
  caramel: [0.44, 0.34, 0.56],
  cocoa: [0.5, 0.48, 0.36],
  eggs: [0.5, 0.36, 0.62],
  fish: [0.47, 0.36, 0.7],
  flour: [0.5, 0.62, 0.62],
  milk: [0.45, 0.93, 0.72],
  oilwater: [0.78, 0.45, 0.42],
  peanut: [0.42, 0.33, 0.4],
  prawns: [0.5, 0.6, 0.5],
  salt: [0.5, 0.33, 0.34],
  soy: [0.4, 0.93, 0.52],
  sugar: [0.7, 0.36, 0.5],
  wheat: [0.42, 0.3, 0.5],
  yellow: [0.44, 0.34, 0.56],
};

const between = (value: number, most: number) =>
  Math.max(0, Math.min(most, Math.round(value)));

async function makePhoto(file: string) {
  const name = path.parse(file).name;
  const square = squares[name];
  if (!square) throw new Error(`Add the square of "${name}" in ${import.meta.filename}.`);
  const original = `${from}/photos/${file}`;
  const { width, height } = await sharp(original).metadata();
  const [x, y, part] = square;
  const size = Math.min(Math.round(part * width), width, height);
  const area = {
    left: between(x * width - size / 2, width - size),
    top: between(y * width - size / 2, height - size),
    width: size,
    height: size,
  };

  await Promise.all([
    ...[160, 480].map((edge) =>
      sharp(original)
        .extract(area)
        .resize(edge)
        .webp({ quality: 66 })
        .toFile(`${to}/${name}-${edge}.webp`),
    ),
    ...[900, 1600].map((edge) =>
      sharp(original)
        .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 70 })
        .toFile(`${to}/${name}-${edge}.webp`),
    ),
  ]);
}

await rm(to, { recursive: true, force: true });
await mkdir(to, { recursive: true });
await cp(`${from}/finished`, to, { recursive: true });
await sharp(`${from}/finished/label/pack.webp`)
  .resize({ width: 900, withoutEnlargement: true })
  .webp({ quality: 74 })
  .toFile(`${to}/label/pack.webp`);
// Only the magnifying glass needs the bread this large.
await sharp(`${from}/photos/bread.jpg`)
  .resize({ width: 2400, withoutEnlargement: true })
  .webp({ quality: 62 })
  .toFile(`${to}/bread-large.webp`);

const photos = (await readdir(`${from}/photos`)).filter((file) => !file.startsWith("."));
await Promise.all(photos.map(makePhoto));
console.log(`${photos.length} photos are ready in ${to}.`);
