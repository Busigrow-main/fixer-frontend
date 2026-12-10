import {
  buildCustomerPricingSummary,
  formatInr,
  formatScheduleLabel,
  formatVisitSlot,
  getCustomerStatusView,
  getCustomerDisplayAmount,
  statusToneClasses,
} from "./customer-booking";

describe("customer-booking helpers", () => {
  describe("status", () => {
    it("maps statuses for customers", () => {
      expect(getCustomerStatusView("PENDING").label).toContain("Finding");
      expect(getCustomerStatusView("CANCELLED").tone).toBe("danger");
      expect(statusToneClasses("danger").dot).toContain("red");
    });

    it("covers tone class branches", () => {
      expect(statusToneClasses("pending").badge).toContain("amber");
      expect(statusToneClasses("active").dot).toContain("sky");
      expect(statusToneClasses("success").dot).toContain("green");
      expect(statusToneClasses("neutral").dot).toContain("zinc");
    });

    it("handles warranty claim and arrival edge cases", () => {
      expect(
        getCustomerStatusView("ASSIGNED", { isWarrantyClaim: true }).label,
      ).toBe("Warranty claim");
      expect(
        getCustomerStatusView("EN_ROUTE", {
          hasTechnicianAssigned: true,
          arrivalAt: null,
        }).label,
      ).toContain("on the way");
      expect(
        getCustomerStatusView("EN_ROUTE", {
          hasTechnicianAssigned: true,
          arrivalAt: "2026-09-23T10:00:00.000Z",
        }).label,
      ).toContain("arrived");
      expect(getCustomerStatusView("ASSIGNED").label).toBe("Awaiting assignment");
      expect(getCustomerStatusView("CONFIRMED").label).toBe("Awaiting assignment");
      expect(getCustomerStatusView("CANCELLED").label).toBe("Cancelled");
    });
  });

  describe("pricing", () => {
    it("builds pricing summary from invoice data", () => {
      const summary = buildCustomerPricingSummary({
        estimatedAmount: 499,
        invoiceData: {
          serviceTotal: 499,
          partsTotal: 200,
          additionalCharges: [{ amount: 50, label: "Gas" }],
          totalAmount: 749,
        },
      });
      expect(summary.displayLabel).toBe("Current total");
      expect(formatInr(summary.totalAmount)).toBe("₹749");
    });

    it("prefers server-provided pricing payload when present", () => {
      const summary = buildCustomerPricingSummary({
        estimatedAmount: 1,
        invoiceData: { serviceTotal: 1, totalAmount: 1 },
        pricing: {
          estimatedAmount: 499,
          serviceTotal: 499,
          partsTotal: 100,
          additionalChargesTotal: 0,
          totalAmount: 599,
          hasExtras: true,
          isFinal: false,
          displayLabel: "Current total",
        },
      });
      expect(summary.totalAmount).toBe(599);
      expect(summary.displayLabel).toBe("Current total");
    });

    it("formats zero and large INR amounts", () => {
      expect(formatInr(0)).toBe("₹0");
      expect(formatInr(12500)).toBe("₹12,500");
      expect(formatInr(undefined as unknown as number)).toBe("₹0");
    });

    it("shows the admin service charge when it differs from the original estimate", () => {
      const summary = buildCustomerPricingSummary({
        estimatedAmount: 499,
        invoiceData: { serviceTotal: 349, partsTotal: 0, totalAmount: 349 },
      });
      expect(summary.displayLabel).toBe("Current total");
      expect(summary.totalAmount).toBe(349);
    });

    it("shows the recalculated total after an admin changes the service price", () => {
      const summary = buildCustomerPricingSummary({
        estimatedAmount: 499,
        invoiceData: { serviceTotal: 700, partsTotal: 0, totalAmount: 826 },
      });

      expect(summary.displayLabel).toBe("Current total");
      expect(getCustomerDisplayAmount(summary)).toBe(826);
    });

    it("marks unpaid incomplete bookings as estimated even without estimate field", () => {
      const summary = buildCustomerPricingSummary({
        invoiceData: { serviceTotal: 249, partsTotal: 0, totalAmount: 249 },
      });
      expect(summary.estimatedAmount).toBe(249);
      expect(summary.displayLabel).toBe("Estimated");
    });
  });

  describe("schedule formatting", () => {
    it("formats visit slots", () => {
      expect(formatVisitSlot("MORNING")).toContain("Morning");
      expect(formatVisitSlot("AFTERNOON")).toContain("Afternoon");
      expect(formatVisitSlot("EVENING")).toContain("Evening");
      expect(formatVisitSlot(null)).toBe("");
      expect(formatVisitSlot("NOPE")).toBe("");
    });

    it("formats schedule from expectedArrivalAt", () => {
      const label = formatScheduleLabel({
        schedule: {
          expectedArrivalAt: "2026-09-24T10:30:00.000Z",
          source: "expected",
        },
      });
      expect(label).toBeTruthy();
      expect(label).toMatch(/^Scheduled:/);
      expect(label).toMatch(/Sep|Sept|9/i);
    });

    it("labels the actual upcoming visit as scheduled", () => {
      expect(
        formatScheduleLabel({
          upcomingVisit: { scheduledDate: "2026-09-25T08:00:00.000Z" },
        }),
      ).toMatch(/^Scheduled:/);
    });

    it("labels the customer preference as requested, not confirmed", () => {
      expect(
        formatScheduleLabel({
          preferredVisitDate: "2026-09-26",
          preferredVisitSlot: "MORNING",
        }),
      ).toBe("Requested: 2026-09-26 · Morning (8am–12pm)");

      expect(
        formatScheduleLabel({
          schedule: { preferredVisitDate: "2026-09-27", preferredVisitSlot: null },
        }),
      ).toBe("Requested: 2026-09-27");
    });

    it("uses the top-level expected arrival when the schedule object is absent", () => {
      expect(
        formatScheduleLabel({
          expectedArrivalAt: "2026-09-24T10:30:00.000Z",
        }),
      ).toMatch(/^Scheduled:/);
    });

    it("returns null when no schedule info", () => {
      expect(formatScheduleLabel({})).toBeNull();
      expect(
        formatScheduleLabel({
          schedule: { expectedArrivalAt: "not-a-date", source: "expected" },
          upcomingVisit: { scheduledDate: "also-bad" },
        }),
      ).toBeNull();
    });
  });
});
