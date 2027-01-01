import { useMedia } from "./use-media";

/** True when this person asked their device for less movement. */
export const useCalm = () => useMedia("(prefers-reduced-motion: reduce)", true);
