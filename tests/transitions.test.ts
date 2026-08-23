import { describe, expect, it } from "vitest";
import { canTransition } from "@/lib/bookings";

describe("canTransition role matrix", () => {
  it("lets staff advance the booking lifecycle", () => {
    expect(canTransition("submitted", "under_review", "staff")).toBe(true);
    expect(canTransition("submitted", "approved", "staff")).toBe(true);
    expect(canTransition("submitted", "rejected", "staff")).toBe(true);
    expect(canTransition("under_review", "approved", "staff")).toBe(true);
    expect(canTransition("approved", "completed", "staff")).toBe(true);
  });

  it("gives admin the same powers as staff", () => {
    expect(canTransition("under_review", "rejected", "admin")).toBe(true);
    expect(canTransition("approved", "cancelled", "admin")).toBe(true);
  });

  it("lets users cancel their own booking but never decide it", () => {
    expect(canTransition("submitted", "cancelled", "user")).toBe(true);
    expect(canTransition("under_review", "cancelled", "user")).toBe(true);
    expect(canTransition("submitted", "approved", "user")).toBe(false);
    expect(canTransition("under_review", "rejected", "user")).toBe(false);
    expect(canTransition("approved", "completed", "user")).toBe(false);
  });

  it("rejects terminal and invalid transitions", () => {
    expect(canTransition("cancelled", "submitted", "staff")).toBe(false);
    expect(canTransition("completed", "cancelled", "staff")).toBe(false);
    expect(canTransition("submitted", "submitted", "staff")).toBe(false);
    expect(canTransition("rejected", "approved", "staff")).toBe(false);
  });
});
