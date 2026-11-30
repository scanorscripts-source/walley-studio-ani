import { describe, expect, it } from "vitest";
import { getPartRotation, removePartKeyframe, setPartKeyframe } from "./part-animation";

describe("part animation keyframes", () => {
  it("stores frames in chronological order and replaces a frame at the same time", () => {
    let tracks = setPartKeyframe({}, "arm-left", 2, 0.5);
    tracks = setPartKeyframe(tracks, "arm-left", 0, -0.5);
    tracks = setPartKeyframe(tracks, "arm-left", 2, 1);
    expect(tracks["arm-left"]).toEqual([{ time: 0, rotation: -0.5 }, { time: 2, rotation: 1 }]);
  });

  it("interpolates smoothly between frames and clamps outside the range", () => {
    const tracks = setPartKeyframe(setPartKeyframe({}, "head", 1, -1), "head", 3, 1);
    expect(getPartRotation(tracks, "head", 0)).toBe(-1);
    expect(getPartRotation(tracks, "head", 2)).toBe(0);
    expect(getPartRotation(tracks, "head", 4)).toBe(1);
  });

  it("removes a frame and drops empty tracks", () => {
    const tracks = setPartKeyframe({}, "leg-left", 1, 0.2);
    expect(removePartKeyframe(tracks, "leg-left", 1)).toEqual({});
  });

  it("ignores invalid values", () => {
    const tracks = setPartKeyframe({}, "torso", Number.NaN, 1);
    expect(tracks).toEqual({});
  });
});
