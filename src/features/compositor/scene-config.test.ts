import { describe, expect, it } from "vitest";
import {
  clampCameraDepth,
  DEFAULT_SCENE_SETTINGS,
  getParallaxOffset,
  MAX_CAMERA_DEPTH,
  MIN_CAMERA_DEPTH,
} from "./scene-config";

describe("2.5D scene configuration", () => {
  it("provides safe default camera settings", () => {
    expect(DEFAULT_SCENE_SETTINGS).toEqual({
      cameraMode: "perspective",
      cameraDepth: 8,
      parallaxEnabled: true,
    });
  });

  it("clamps camera depth to the supported range", () => {
    expect(clampCameraDepth(MIN_CAMERA_DEPTH - 10)).toBe(MIN_CAMERA_DEPTH);
    expect(clampCameraDepth(MAX_CAMERA_DEPTH + 10)).toBe(MAX_CAMERA_DEPTH);
    expect(clampCameraDepth(7)).toBe(7);
  });

  it("uses the default depth for invalid values", () => {
    expect(clampCameraDepth(Number.NaN)).toBe(DEFAULT_SCENE_SETTINGS.cameraDepth);
    expect(clampCameraDepth(Number.POSITIVE_INFINITY)).toBe(DEFAULT_SCENE_SETTINGS.cameraDepth);
  });

  it("calculates bounded parallax offsets from layer depth", () => {
    expect(getParallaxOffset(1, -1, 8, true)).toEqual({ x: 0.096, y: 0.096 });
    expect(getParallaxOffset(8, -8, 100, true)).toEqual({ x: 0.16, y: 0.16 });
  });

  it("disables parallax without moving the layer", () => {
    expect(getParallaxOffset(1, 1, 8, false)).toEqual({ x: 0, y: 0 });
  });

  it("treats invalid pointer coordinates as centered", () => {
    expect(getParallaxOffset(Number.NaN, Number.POSITIVE_INFINITY, 4, true)).toEqual({
      x: 0,
      y: 0,
    });
  });
});
