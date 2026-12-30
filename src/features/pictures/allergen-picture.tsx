import { allergenPhotos } from "@/config/pictures";
import type { AllergenGroup } from "@/generated/prisma/enums";
import { Photo } from "./photo";
import { WordsTile } from "./words-tile";

type AllergenPictureProps = Omit<React.ComponentProps<typeof Photo>, "name"> & {
  group: AllergenGroup;
};

/** The food behind an allergen group. It fills the nearest box with "relative". */
export function AllergenPicture({ group, ...photo }: AllergenPictureProps) {
  const name = allergenPhotos[group];
  // Sulphite is an additive. Its formula is on many packs.
  if (!name) return <WordsTile words="SO₂" className={photo.className} />;
  return <Photo name={name} {...photo} />;
}
