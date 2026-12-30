import { site } from "@/config/site";
import { createTabStore } from "@/lib/tab-store";

/** What the AI told us about the photo, besides the text. */
export type PhotoNotes = { unclear: string[]; cutOff: boolean };

const text = createTabStore<string>("clara.label");
const notes = createTabStore<PhotoNotes>("clara.photo-notes");
/** The address of the photo in this tab. Never saved, so a reload removes it. */
const photo = createTabStore<string>();

let photoUrl: string | null = null;

function setPhoto(next: string | null) {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = next;
  photo.save(next);
}

/** The list that is being explained. It is never part of the address. */
export const useLabelText = text.use;
export const usePhotoNotes = notes.use;
export const usePhotoUrl = photo.use;

/** Keeps the photo, if there is one: the list is still about the same pack. */
export const saveLabelText = text.save;

/** Starts with a list that did not come from a photo. */
export function startWithText(list: string | null) {
  text.save(list);
  notes.save(null);
  setPhoto(null);
}

export function startWithPhoto(list: string, about: PhotoNotes, url: string) {
  text.save(list);
  notes.save(about);
  setPhoto(url);
}

/** Where to correct the list: next to the photo, or in the text box. */
export function useEditLink() {
  return usePhotoNotes() ? site.links.scanCheck : site.links.scanType;
}
