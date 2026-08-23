import { describe, expect, it } from "vitest";
import { computeFee } from "@/lib/bookings";
import { at } from "./helpers";

const HOURLY = { hourlyRate: 100, halfDayRate: null, fullDayRate: null };

describe("computeFee", () => {
  it("charges hourly below the half-day threshold", () => {
    expect(computeFee(HOURLY, at(10, 8), at(10, 10))).toBe(200);
    expect(computeFee(HOURLY, at(10, 8), at(10, 9))).toBe(100);
  });

  it("applies the half-day rate at 4+ hours", () => {
    const f = { hourlyRate: 100, halfDayRate: 350, fullDayRate: null };
    expect(computeFee(f, at(10, 8), at(10, 12))).toBe(350);
    expect(computeFee(f, at(10, 8), at(10, 11))).toBe(300);
  });

  it("applies the full-day rate at 8+ hours", () => {
    const f = { hourlyRate: 100, halfDayRate: 350, fullDayRate: 650 };
    expect(computeFee(f, at(10, 8), at(10, 16))).toBe(650);
    expect(computeFee(f, at(10, 8), at(10, 15))).toBe(350);
  });

  it("rounds fractional hourly fees to cents", () => {
    const f = { hourlyRate: 85.5, halfDayRate: null, fullDayRate: null };
    const start = at(10, 8);
    const end = new Date(start);
    end.setHours(9, 30, 0, 0);
    expect(computeFee(f, start, end)).toBe(128.25);
  });

  it("returns null for non-positive or unratable slots", () => {
    expect(computeFee(HOURLY, at(10, 8), at(10, 8))).toBeNull();
    expect(
      computeFee({ hourlyRate: null, halfDayRate: null, fullDayRate: null }, at(10, 8), at(10, 10))
    ).toBeNull();
  });
});
