import { describe, expect, it } from "vitest";
import {
  FIXXER_AC_SERVICE_SAC,
  FIXXER_SERVICE_GST_PERCENT,
  FIXXER_SERVICE_SAC,
  breakdownGstInvoice,
  fixxerServiceSac,
  readServiceInvoiceGst,
  serviceGstBillTotalsHtml,
  serviceGstJobSheetRows,
} from "./gst";

describe("Fixxer service GST (frontend)", () => {
  it("uses household-appliance repair SAC 998715 for AC and other household appliances", () => {
    expect(FIXXER_SERVICE_GST_PERCENT).toBe(18);
    expect(fixxerServiceSac("Refrigerator")).toBe(FIXXER_SERVICE_SAC);
    expect(fixxerServiceSac("ac-repair")).toBe(FIXXER_AC_SERVICE_SAC);
  });

  it("reads backend invoice GST breakdown", () => {
    const gst = readServiceInvoiceGst({
      taxableValue: 1000,
      taxPercent: 18,
      taxAmount: 180,
      cgstAmount: 90,
      sgstAmount: 90,
      igstAmount: 0,
      sacCode: "998715",
      supplyType: "INTRA",
      totalAmount: 1180,
    });
    expect(gst?.taxAmount).toBe(180);
    expect(gst?.cgstAmount).toBe(90);
    expect(gst?.sacCode).toBe("998715");
  });

  it("renders GST rows for job sheet and retail bill", () => {
    const inv = {
      taxableValue: 1000,
      taxPercent: 18,
      taxAmount: 180,
      cgstAmount: 90,
      sgstAmount: 90,
      igstAmount: 0,
      sacCode: "998715",
      supplyType: "INTRA" as const,
    };
    expect(serviceGstJobSheetRows(inv)).toContain("Taxable value");
    expect(serviceGstJobSheetRows(inv)).toContain("CGST");
    expect(serviceGstBillTotalsHtml(inv)).toContain("SAC");
    expect(serviceGstBillTotalsHtml(inv)).toContain("SGST");
  });

  it("does not assume intra-state when the supply type is missing", () => {
    const inv = {
      taxableValue: 84.75,
      taxAmount: 15.25,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      lineItems: [{
        description: "Repair service",
        taxableAmount: 84.75,
        taxAmount: 15.25,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        taxPercent: 18,
      }],
    };

    expect(readServiceInvoiceGst(inv)?.supplyType).toBeUndefined();
    expect(serviceGstJobSheetRows(inv)).toContain("supply type pending");
    expect(serviceGstBillTotalsHtml(inv)).toContain("supply type pending");
    expect(serviceGstJobSheetRows(inv)).not.toContain("CGST");
    expect(serviceGstJobSheetRows(inv)).not.toContain("SGST");
  });

  it("extracts inclusive GST without assigning a split when supply type is unknown", () => {
    const invoice = breakdownGstInvoice({
      lineItems: [{ description: "Spare part", quantity: 1, unitPrice: 100, taxPercent: 18, hsn: "8532" }],
    });

    expect(invoice.totalAmount).toBe(100);
    expect(invoice.taxableValue).toBe(84.75);
    expect(invoice.taxAmount).toBe(15.25);
    expect(invoice.cgstAmount).toBeUndefined();
    expect(invoice.sgstAmount).toBeUndefined();
    expect(invoice.igstAmount).toBeUndefined();
    expect(invoice.taxConfigurationComplete).toBe(false);
  });

  it("keeps a single-line taxable value concise and aligned with its amount", () => {
    const html = serviceGstBillTotalsHtml({
      taxPercent: 18,
      taxAmount: 83.75,
      supplyType: "INTRA",
      lineItems: [{
        description: "Air Conditioner - AC Cleaning & Repair",
        taxableAmount: 465.25,
        taxPercent: 18,
        taxAmount: 83.75,
        cgstAmount: 41.88,
        sgstAmount: 41.87,
        supplyType: "INTRA",
      }],
    });

    expect(html).toContain("<span>Taxable value</span><span>₹465.25</span>");
    expect(html).not.toContain("Air Conditioner - AC Cleaning & Repair · Taxable value");
  });
});
