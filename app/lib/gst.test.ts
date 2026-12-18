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
      priceMode: "EXCLUSIVE" as const,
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
    expect(serviceGstBillTotalsHtml(inv)).toContain("SGST 9% (added)");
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

    expect(html).toContain("<span>Taxable subtotal</span><span>₹465.25</span>");
    expect(html).not.toContain("Air Conditioner - AC Cleaning & Repair");
  });

  it("labels tax as added for exclusive service invoices", () => {
    const html = serviceGstBillTotalsHtml({
      priceMode: "EXCLUSIVE",
      taxableValue: 1000,
      taxPercent: 18,
      taxAmount: 180,
      cgstAmount: 90,
      sgstAmount: 90,
      supplyType: "INTRA",
      lineItems: [{
        description: "Repair service",
        quantity: 1,
        unitPrice: 1000,
        amount: 1180,
        taxableAmount: 1000,
        taxPercent: 18,
        taxAmount: 180,
        cgstAmount: 90,
        sgstAmount: 90,
        supplyType: "INTRA",
      }],
    });

    expect(html).toContain("CGST 9% added");
    expect(html).toContain("SGST 9% added");
    expect(html).not.toContain("included");
  });

  it("defaults invoices without a saved mode to GST-inclusive pricing", () => {
    const gst = readServiceInvoiceGst({
      taxableValue: 465.25,
      taxPercent: 18,
      taxAmount: 83.75,
      cgstAmount: 41.88,
      sgstAmount: 41.87,
      supplyType: "INTRA",
      totalAmount: 549,
    });

    expect(gst?.priceMode).toBe("INCLUSIVE");
    expect(serviceGstBillTotalsHtml({
      taxableValue: 465.25,
      taxPercent: 18,
      taxAmount: 83.75,
      cgstAmount: 41.88,
      sgstAmount: 41.87,
      supplyType: "INTRA",
    })).toContain("SGST 9% (included)");
  });

  it("mandatory acceptance: ₹845 spare part stays ₹845 by default (never ₹996.10)", () => {
    const invoice = breakdownGstInvoice({
      lineItems: [{ description: "Spare part", quantity: 1, unitPrice: 845, taxPercent: 18, hsn: "8415" }],
      supplyType: "INTRA",
    });

    expect(invoice.totalAmount).toBe(845);
    expect(invoice.taxableValue).toBe(716.1);
    expect(invoice.taxAmount).toBe(128.9);
    expect(invoice.cgstAmount).toBe(64.45);
    expect(invoice.sgstAmount).toBe(64.45);
  });

  it("keeps ₹249 repair + ₹845 spare part at ₹1,094 by default", () => {
    const invoice = breakdownGstInvoice({
      lineItems: [
        { description: "Repair service", quantity: 1, unitPrice: 249, taxPercent: 18 },
        { description: "Spare part", quantity: 1, unitPrice: 845, taxPercent: 18 },
      ],
      supplyType: "INTRA",
    });

    expect(invoice.totalAmount).toBe(1094);
    expect(invoice.taxableValue).toBe(927.12);
    expect(invoice.taxAmount).toBe(166.88);
  });

  it("groups bill GST summary by supply type and rate for multi-rate invoices", () => {
    const html = serviceGstBillTotalsHtml({
      taxableValue: 657.45,
      taxAmount: 91.55,
      cgstAmount: 45.78,
      sgstAmount: 45.78,
      supplyType: "INTRA",
      lineItems: [
        {
          description: "Repair service",
          taxableAmount: 211.02,
          taxPercent: 18,
          taxAmount: 37.98,
          cgstAmount: 18.99,
          sgstAmount: 18.99,
          supplyType: "INTRA",
        },
        {
          description: "Fan Motor",
          taxableAmount: 446.43,
          taxPercent: 12,
          taxAmount: 53.57,
          cgstAmount: 26.79,
          sgstAmount: 26.79,
          supplyType: "INTRA",
        },
      ],
    });

    expect(html).toContain("Taxable subtotal");
    expect(html).toContain("657.45");
    expect(html).toContain("<span>CGST 9% included</span><span>₹18.99</span>");
    expect(html).toContain("<span>SGST 9% included</span><span>₹18.99</span>");
    expect(html).toContain("<span>CGST 6% included</span><span>₹26.79</span>");
    expect(html).toContain("<span>SGST 6% included</span><span>₹26.79</span>");
    expect(html).not.toContain("Repair service ·");
    expect(html).not.toContain("Fan Motor ·");
  });

  it("excludes lines without GST configuration from bill totals without inventing tax", () => {
    const html = serviceGstBillTotalsHtml({
      taxableValue: 211.02,
      taxAmount: 37.98,
      cgstAmount: 18.99,
      sgstAmount: 18.99,
      supplyType: "INTRA",
      taxConfigurationComplete: false,
      lineItems: [
        {
          description: "Repair service",
          taxableAmount: 211.02,
          taxPercent: 18,
          taxAmount: 37.98,
          cgstAmount: 18.99,
          sgstAmount: 18.99,
          supplyType: "INTRA",
        },
        {
          description: "LG Drain Pump - Series 333",
          quantity: 1,
          unitPrice: 300,
          grossAmount: 300,
          taxableAmount: undefined,
          taxPercent: undefined,
        },
      ],
    });

    expect(html).toContain("Taxable subtotal");
    expect(html).toContain("211.02");
    expect(html).toContain("Tax breakup incomplete");
    expect(html).not.toContain("300");
    expect(html).not.toContain("GST configuration pending");
    expect(html).not.toContain("Pending for some lines");
  });
});
