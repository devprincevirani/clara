import { needsCheck } from "./check/label-rows";
import { useLabelText, usePhotoNotes } from "./label-store";

/**
 * Where the list of this tab goes on: to its result, or first to the check, when
 * words in the photo were hard to read. Null when there is no list.
 */
export function useLastList(): "result" | "check" | null {
  const text = useLabelText();
  const notes = usePhotoNotes();
  if (!text) return null;
  return notes && !notes.checked && needsCheck(text, notes) ? "check" : "result";
}
