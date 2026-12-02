import { describe, expect, it } from "vitest";
import { statusOptions } from "./admin-booking-status";

describe("statusOptions", () => {
  it("does not offer ASSIGNED from IN_PROGRESS", () => {
    expect(statusOptions("IN_PROGRESS")).toEqual([
      "IN_PROGRESS",
      "PENDING",
      "CONFIRMED",
      "COMPLETED",
      "RESCHEDULED",
      "CANCELLED",
    ]);
  });

  it("only offers moves the API accepts from CONFIRMED", () => {
    const opts = statusOptions("CONFIRMED");
    expect(opts[0]).toBe("CONFIRMED");
    expect(opts).not.toContain("IN_PROGRESS");
    expect(opts).not.toContain("COMPLETED");
    expect(opts).toContain("ASSIGNED");
    expect(opts).toContain("CANCELLED");
  });

  it("locks a cancelled booking", () => {
    expect(statusOptions("CANCELLED")).toEqual(["CANCELLED"]);
  });

  it("shows everything for an unknown legacy status", () => {
    expect(statusOptions("WEIRD")).toContain("PENDING");
  });
});
