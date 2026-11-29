import { describe, expect, it } from "vitest";
import { DAY_PERIODS, getDayPeriod } from "./environment";

describe("scene day periods", () => {
  it("provides morning, afternoon, sunset and night presets", () => {
    expect(DAY_PERIODS.map((period) => period.id)).toEqual(["morning", "afternoon", "sunset", "night"]);
  });

  it("switches from sunlight to moonlight at night", () => {
    expect(getDayPeriod("morning").sunVisible).toBe(true);
    expect(getDayPeriod("night").sunVisible).toBe(false);
    expect(getDayPeriod("night").moonVisible).toBe(true);
    expect(getDayPeriod("night").ambient).toBeLessThan(getDayPeriod("afternoon").ambient);
  });
});
