/** The size of a photo in its own pixels, or of the frame on the screen. */
export type Size = { width: number; height: number };

/**
 * What the frame shows: x and y are the point of the photo in the middle, from
 * 0 to 1. With zoom 1 the whole photo fits into the frame.
 */
export type PhotoView = { x: number; y: number; zoom: number };

const between = (low: number, value: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** How much smaller the photo must be to fit into the frame. */
const wholeScale = (photo: Size, frame: Size) =>
  Math.min(frame.width / photo.width, frame.height / photo.height);

/** Close enough for small print, also in a very large photo. */
const maxZoom = (photo: Size, frame: Size) => Math.max(4, 2 / wholeScale(photo, frame));

/**
 * As wide as the frame, so that no line of the label loses its end and the
 * print is large. A very tall photo starts smaller, and can be made larger.
 */
export function startView(photo: Size, frame: Size): PhotoView {
  const wide = frame.width / photo.width / wholeScale(photo, frame);
  return { x: 0.5, y: 0.5, zoom: Math.min(wide, 2.4) };
}

/** The same view, but without empty space beside a photo that is large enough. */
export function insideFrame(view: PhotoView, photo: Size, frame: Size): PhotoView {
  const zoom = between(1, view.zoom, maxZoom(photo, frame));
  const scale = wholeScale(photo, frame) * zoom;
  const middle = (point: number, size: number, space: number) => {
    const half = space / 2 / (size * scale);
    return half >= 0.5 ? 0.5 : between(half, point, 1 - half);
  };
  return {
    x: middle(view.x, photo.width, frame.width),
    y: middle(view.y, photo.height, frame.height),
    zoom,
  };
}

/** Where the photo lies, in pixels from the top left corner of the frame. */
export function placePhoto(view: PhotoView, photo: Size, frame: Size) {
  const { x, y, zoom } = insideFrame(view, photo, frame);
  const scale = wholeScale(photo, frame) * zoom;
  const width = photo.width * scale;
  const height = photo.height * scale;
  return {
    left: frame.width / 2 - x * width,
    top: frame.height / 2 - y * height,
    width,
    height,
  };
}

/** Zooms, and the point under the finger stays where it is. */
export function zoomAt(
  view: PhotoView,
  factor: number,
  point: { x: number; y: number },
  photo: Size,
  frame: Size,
): PhotoView {
  const before = placePhoto(view, photo, frame);
  const zoom = between(1, view.zoom * factor, maxZoom(photo, frame));
  const grows = zoom / insideFrame(view, photo, frame).zoom;
  const middle = (at: number, start: number, size: number, space: number) =>
    // The same part of the photo as before, seen from the new middle.
    (at - start) / size + (space / 2 - at) / (size * grows);
  return insideFrame(
    {
      x: middle(point.x, before.left, before.width, frame.width),
      y: middle(point.y, before.top, before.height, frame.height),
      zoom,
    },
    photo,
    frame,
  );
}

/** Moves the photo by a distance on the screen. */
export function moveBy(
  view: PhotoView,
  by: { x: number; y: number },
  photo: Size,
  frame: Size,
): PhotoView {
  const { width, height } = placePhoto(view, photo, frame);
  const { x, y, zoom } = insideFrame(view, photo, frame);
  return insideFrame({ x: x - by.x / width, y: y - by.y / height, zoom }, photo, frame);
}
