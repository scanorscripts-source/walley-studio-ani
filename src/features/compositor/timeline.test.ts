import { describe, expect, it } from "vitest";
import {
  clampTimelineTime,
  DEFAULT_TIMELINE_DURATION,
  formatTimelineTime,
  getCharacterPose,
} from "./timeline";

describe("animation timeline helpers", () => {
  it("clamps time to the timeline range and handles invalid values", () => {
    expect(clampTimelineTime(-2)).toBe(0);
    expect(clampTimelineTime(14)).toBe(DEFAULT_TIMELINE_DURATION);
    expect(clampTimelineTime(Number.NaN)).toBe(0);
    expect(clampTimelineTime(4, 6)).toBe(4);
    expect(clampTimelineTime(9, 6)).toBe(6);
  });

  it("formats the playhead as minutes, seconds and hundredths", () => {
    expect(formatTimelineTime(0)).toBe("00:00.00");
    expect(formatTimelineTime(5.25)).toBe("00:05.25");
    expect(formatTimelineTime(10)).toBe("00:10.00");
  });

  it("moves the character smoothly across the scene over the duration", () => {
    expect(getCharacterPose(0).x).toBe(-2.2);
    expect(getCharacterPose(10).x).toBe(2.2);
    expect(getCharacterPose(5).x).toBeCloseTo(0);
    expect(getCharacterPose(-5).x).toBe(-2.2);
  });

  it("keeps the character pose finite for invalid input", () => {
    const pose = getCharacterPose(Number.NaN);
    expect(Number.isFinite(pose.x)).toBe(true);
    expect(Number.isFinite(pose.y)).toBe(true);
    expect(Number.isFinite(pose.rotation)).toBe(true);
  });
});
