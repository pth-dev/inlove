import { describe, expect, it } from "vitest";
import {
  calculateAge,
  calculateLoveDuration,
  formatIsoDateVi,
  getMilestoneDelta,
  getNextMilestone,
  getZodiacFromIso,
  getZodiacSign,
} from "./love-math";

describe("love-math", () => {
  it("calculates exact 1-year love duration", () => {
    const start = new Date("2025-12-16T00:00:00Z");
    const now = new Date("2026-12-16T08:42:17Z");
    const result = calculateLoveDuration(start, now);

    expect(result.totalDays).toBe(365);
    expect(result.years).toBe(1);
    expect(result.months).toBe(0);
    expect(result.days).toBe(0);
    expect(result.hours).toBe(8);
    expect(result.minutes).toBe(42);
    expect(result.seconds).toBe(17);
  });

  it("handles leap year correctly", () => {
    const start = new Date("2024-01-01T00:00:00Z");
    const now = new Date("2025-01-01T00:00:00Z");
    const result = calculateLoveDuration(start, now);
    expect(result.totalDays).toBe(366);
    expect(result.years).toBe(1);
  });

  it("returns zeros when start date is in the future", () => {
    const start = new Date("2027-01-01T00:00:00Z");
    const now = new Date("2026-12-16T00:00:00Z");
    expect(calculateLoveDuration(start, now).totalDays).toBe(0);
  });

  it("finds next milestone after 365 days", () => {
    const next = getNextMilestone(365);
    expect(next.targetDays).toBe(500);
    expect(next.daysRemaining).toBe(135);
    expect(next.label).toBe("500 ngày");
  });

  it("computes Vietnamese zodiac signs accurately", () => {
    expect(getZodiacSign(3, 5)).toBe("Song Ngư");
    expect(getZodiacSign(8, 12)).toBe("Sư Tử");
    expect(getZodiacSign(12, 25)).toBe("Ma Kết");
    expect(getZodiacFromIso("2003-03-05")).toBe("Song Ngư");
  });

  it("calculates age accurately before and after birthday", () => {
    const now = new Date("2026-12-18T12:00:00");
    expect(calculateAge("2002-08-12", now)).toBe(24);
    expect(calculateAge("2002-12-25", now)).toBe(23);
  });

  it("computes recurring and non-recurring milestone deltas", () => {
    const now = new Date("2026-12-18T12:00:00");
    expect(getMilestoneDelta("2025-12-18", true, now)).toEqual({
      days: 0,
      status: "today",
      label: "Hôm nay",
    });
    expect(getMilestoneDelta("2025-12-25", true, now)).toEqual({
      days: 7,
      status: "upcoming",
      label: "Còn 7 ngày",
    });
    expect(getMilestoneDelta("2026-12-08", false, now)).toEqual({
      days: 10,
      status: "past",
      label: "Đã qua 10 ngày",
    });
    expect(formatIsoDateVi("2025-12-16")).toBe("16/12/2025");
  });
});
