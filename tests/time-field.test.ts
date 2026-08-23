import { describe, expect, it } from "vitest";
import {
  formatTimeLabel,
  parseTimeInput,
  timeOptionsAllDay,
  timeOptionsForDay,
} from "@/components/time-field";

const HOURS = [
  { dow: 0, open: "08:00", close: "18:00" },
  { dow: 1, open: "08:00", close: "18:00" },
];

describe("time-field helpers", () => {
  it("formats 24h times as 12h AM/PM", () => {
    expect(formatTimeLabel("08:00")).toBe("08:00 AM");
    expect(formatTimeLabel("14:30")).toBe("02:30 PM");
    expect(formatTimeLabel("00:00")).toBe("12:00 AM");
    expect(formatTimeLabel("12:00")).toBe("12:00 PM");
  });

  it("generates 15-minute options from opening hours", () => {
    const { from, to } = timeOptionsForDay(HOURS, "2026-08-24"); // Monday
    expect(from[0]).toBe("08:00");
    expect(from[1]).toBe("08:15");
    expect(from[2]).toBe("08:30");
    // Closing time is excluded from From (zero-length slot) but included in To.
    expect(from).not.toContain("18:00");
    expect(to[to.length - 1]).toBe("18:00");
  });

  it("falls back to default hours when the day has no published hours", () => {
    const { from, to } = timeOptionsForDay([], "2026-08-24");
    expect(from[0]).toBe("08:00");
    expect(to[to.length - 1]).toBe("18:00");
  });

  it("generates all-day options at 15-minute intervals", () => {
    const { from, to } = timeOptionsAllDay();
    expect(from[0]).toBe("00:00");
    expect(from[1]).toBe("00:15");
    expect(to[to.length - 1]).toBe("23:45");
    expect(to).toContain("23:00");
  });

  it("parses typed 24h times", () => {
    expect(parseTimeInput("9")).toBe("09:00");
    expect(parseTimeInput("09:15")).toBe("09:15");
    expect(parseTimeInput("23:45")).toBe("23:45");
  });

  it("parses typed 12h times with AM/PM", () => {
    expect(parseTimeInput("6pm")).toBe("18:00");
    expect(parseTimeInput("6:45 PM")).toBe("18:45");
    expect(parseTimeInput("12:00 AM")).toBe("00:00");
    expect(parseTimeInput("12 pm")).toBe("12:00");
  });

  it("rejects invalid input", () => {
    expect(parseTimeInput("")).toBeNull();
    expect(parseTimeInput("abc")).toBeNull();
    expect(parseTimeInput("25:00")).toBeNull();
    expect(parseTimeInput("13:00 PM")).toBeNull();
    expect(parseTimeInput("09:75")).toBeNull();
  });
});
