import { describe, expect, it } from "vitest";
import { addDays, addsUp, canOpen, fromPaise, hasRole, istDay, words } from "./erp";

const stores = { role: "STAFF", staffRoles: ["STORES"] };

describe("page access", () => {
  it("opens only the pages a staff role works on", () => {
    expect(canOpen(stores, "/admin/stock")).toBe(true);
    expect(canOpen(stores, "/admin/bookings/abc")).toBe(true);
    expect(canOpen(stores, "/admin/pay")).toBe(false);
    expect(canOpen(stores, "/admin")).toBe(false);
    expect(canOpen(stores, "/admin/users")).toBe(false);
    // A longer name must not slip through on a shared start.
    expect(canOpen(stores, "/admin/stockroom")).toBe(false);
  });
  it("lets admins in everywhere and customers nowhere", () => {
    expect(canOpen({ role: "ADMIN" }, "/admin/staff")).toBe(true);
    expect(canOpen({ role: "CUSTOMER", staffRoles: ["FINANCE"] }, "/admin/pay")).toBe(false);
    expect(hasRole(null, "FINANCE")).toBe(false);
  });
});

describe("amounts and days", () => {
  it("shows paise as rupees", () => expect(fromPaise(135000)).toContain("1,350.00"));
  it("checks a split bill in paise", () => {
    expect(addsUp(["0.1", "0.2"], 0.3)).toBe(true);
    expect(addsUp(["500", "999"], 1500)).toBe(false);
    expect(addsUp(["1600", "-100"], 1500)).toBe(false);
  });
  it("uses the day in India", () => {
    expect(istDay("2026-12-21T19:00:00Z")).toBe("2026-12-22");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("writes codes as words", () => expect(words("PARTIALLY_RECEIVED")).toBe("Partially received"));
});
