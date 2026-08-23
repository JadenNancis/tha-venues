import { beforeEach, describe, expect, it } from "vitest";
import {
  deleteOverride,
  listOverrides,
  markAvailable,
  markUnavailable,
} from "@/lib/overrides";
import { at, resetDb, seedFacility } from "./helpers";

describe("availability overrides", () => {
  let facilityId: string;

  beforeEach(() => {
    resetDb();
    facilityId = seedFacility().id;
  });

  it("stores an unavailable window with its reason", () => {
    markUnavailable(facilityId, at(10, 8), at(10, 16), "Maintenance", null);
    const rows = listOverrides(facilityId);
    expect(rows).toHaveLength(1);
    expect(rows[0].reason).toBe("Maintenance");
  });

  it("removes a window entirely when reopened exactly", () => {
    markUnavailable(facilityId, at(10, 8), at(10, 16), null, null);
    markAvailable(facilityId, at(10, 8), at(10, 16));
    expect(listOverrides(facilityId)).toHaveLength(0);
  });

  it("splits an override around a partial reopen", () => {
    markUnavailable(facilityId, at(10, 8), at(10, 16), "Maint", null);
    markAvailable(facilityId, at(10, 10), at(10, 12));

    const rows = [...listOverrides(facilityId)].sort(
      (a, b) => a.startAt.getTime() - b.startAt.getTime()
    );
    expect(rows.map((r) => [r.startAt.getHours(), r.endAt.getHours()])).toEqual([
      [8, 10],
      [12, 16],
    ]);
    expect(rows.every((r) => r.reason === "Maint")).toBe(true);
  });

  it("leaves an override untouched when the reopen misses it", () => {
    markUnavailable(facilityId, at(10, 8), at(10, 9), null, null);
    markAvailable(facilityId, at(10, 10), at(10, 11));
    expect(listOverrides(facilityId)).toHaveLength(1);
  });

  it("splits two overlapping overrides around a bridging reopen", () => {
    markUnavailable(facilityId, at(10, 8), at(10, 10), null, null);
    markUnavailable(facilityId, at(10, 11), at(10, 13), null, null);
    markAvailable(facilityId, at(10, 9), at(10, 12));

    const rows = [...listOverrides(facilityId)].sort(
      (a, b) => a.startAt.getTime() - b.startAt.getTime()
    );
    expect(rows.map((r) => [r.startAt.getHours(), r.endAt.getHours()])).toEqual([
      [8, 9],
      [12, 13],
    ]);
  });

  it("deletes a single override by id", () => {
    markUnavailable(facilityId, at(10, 8), at(10, 10), null, null);
    const [row] = listOverrides(facilityId);
    deleteOverride(row.id);
    expect(listOverrides(facilityId)).toHaveLength(0);
  });
});
