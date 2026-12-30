import { describe, expect, it } from "vitest";
import {
  insideFrame,
  moveBy,
  placePhoto,
  startView,
  zoomAt,
} from "@/features/scan/check/photo-place";

const frame = { width: 400, height: 300 };
const photo = { width: 1000, height: 1500 };

describe("the place of the photo in its frame", () => {
  it("starts as wide as the frame, so that no line loses its end", () => {
    const place = placePhoto(startView(photo, frame), photo, frame);
    expect(place.left).toBeCloseTo(0);
    expect(place.width).toBeCloseTo(400);
    expect(place.height).toBeCloseTo(600);
  });

  it("shows a wide photo whole", () => {
    const wide = { width: 3000, height: 300 };
    expect(startView(wide, frame).zoom).toBeCloseTo(1);
    expect(placePhoto(startView(wide, frame), wide, frame).height).toBeCloseTo(40);
  });

  it("does not start too close on a very tall photo", () => {
    expect(startView({ width: 200, height: 4000 }, frame).zoom).toBe(2.4);
  });

  it("leaves no empty space beside a large photo", () => {
    const far = moveBy(startView(photo, frame), { x: 9_000, y: 9_000 }, photo, frame);
    const place = placePhoto(far, photo, frame);
    expect(place.left).toBeCloseTo(0);
    expect(place.top).toBeCloseTo(0);
  });

  it("keeps the point under the finger while it zooms", () => {
    const view = { x: 0.5, y: 0.5, zoom: 3 };
    const point = { x: 120, y: 90 };
    const part = (now: typeof view) => {
      const place = placePhoto(now, photo, frame);
      return [(point.x - place.left) / place.width, (point.y - place.top) / place.height];
    };
    const [x, y] = part(view);
    const after = part(zoomAt(view, 1.3, point, photo, frame));
    expect(after[0]).toBeCloseTo(x!);
    expect(after[1]).toBeCloseTo(y!);
  });

  it("never gets smaller than the whole photo", () => {
    expect(insideFrame({ x: 0.2, y: 0.9, zoom: 0.1 }, photo, frame)).toEqual({
      x: 0.5,
      y: 0.5,
      zoom: 1,
    });
  });
});
