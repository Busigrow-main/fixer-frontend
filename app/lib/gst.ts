/** Client-side mirror of backend CGST Rule 35 GST engine (inclusive by default). */

export type GstPriceMode = "INCLUSIVE" | "EXCLUSIVE";
export type GstSupplyType = "INTRA" | "INTER";

export const STANDARD_GST_RATES = [0, 5, 12, 18, 28] as const;

/** Fixxer appliance service — Notification 11/2017 heading 9987 residual @ 18%. */
export const FIXXER_SERVICE_SAC = "998715";
export const FIXXER_AC_SERVICE_SAC = "998713";
export const FIXXER_SERVICE_GST_PERCENT = 18;

export function fixxerServiceSac(serviceNameOrSlug?: string | null): string {
  const key = String(serviceNameOrSlug || "").toLowerCase();
  if (/\bac\b|air.?cond/.test(key)) return FIXXER_AC_SERVICE_SAC;
  return FIXXER_SERVICE_SAC;
}

export type ServiceInvoiceGst = {
  taxableValue: number;
  priceMode: GstPriceMode;
  taxPercent?: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  sacCode?: string;
  supplyType?: GstSupplyType;
  lineItems?: {
    description?: string;
    quantity?: number;
    unitPrice?: number;
    amount?: number;
    grossAmount?: number;
    taxableAmount?: number;
    taxPercent?: number;
    taxAmount?: number;
    cgstAmount?: number;
    sgstAmount?: number;
    igstAmount?: number;
    classificationCode?: string;
    classificationType?: "HSN" | "SAC";
    supplyType?: string;
    taxConfigurationComplete?: boolean;
  }[];
  taxConfigurationComplete?: boolean;
  taxConfigurationIssues?: string[];
};

/** Read GST fields already computed by the backend invoice engine. */
export function readServiceInvoiceGst(invoiceData?: {
  taxableValue?: number;
  taxPercent?: number;
  priceMode?: string;
  taxAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  sacCode?: string;
  supplyType?: string;
  totalAmount?: number;
  serviceTotal?: number;
  partsTotal?: number;
  additionalCharges?: { amount?: number }[];
  lineItems?: ServiceInvoiceGst["lineItems"];
  taxConfigurationComplete?: boolean;
  taxConfigurationIssues?: string[];
} | null): ServiceInvoiceGst | null {
  if (!invoiceData) return null;
  const lineItems = invoiceData.lineItems || [];
  const taxAmount = invoiceData.taxAmount != null
    ? Number(invoiceData.taxAmount) || 0
    : lineItems.reduce((sum, line) => sum + (Number(line.taxAmount) || 0), 0);
  const taxableValue = invoiceData.taxableValue != null
    ? Number(invoiceData.taxableValue) || 0
    : lineItems.reduce((sum, line) => sum + (Number(line.taxableAmount) || 0), 0);
  if (taxAmount <= 0 && taxableValue <= 0 && !invoiceData.sacCode && !lineItems.length) {
    return null;
  }
  const lineSupplyTypes = new Set(
    lineItems
      .map((line) => line.supplyType)
      .filter((type): type is GstSupplyType => type === "INTRA" || type === "INTER"),
  );
  const supplyType: GstSupplyType | undefined =
    invoiceData.supplyType === "INTER" || invoiceData.supplyType === "INTRA"
      ? invoiceData.supplyType
      : Number(invoiceData.igstAmount) > 0
        ? "INTER"
        : Number(invoiceData.cgstAmount) > 0 || Number(invoiceData.sgstAmount) > 0
          ? "INTRA"
          : lineSupplyTypes.size === 1
            ? [...lineSupplyTypes][0]
            : undefined;
  return {
    taxableValue,
    priceMode: invoiceData.priceMode === "EXCLUSIVE" ? "EXCLUSIVE" : "INCLUSIVE",
    taxPercent: invoiceData.taxPercent == null ? undefined : Number(invoiceData.taxPercent),
    taxAmount,
    cgstAmount: Number(invoiceData.cgstAmount) || 0,
    sgstAmount: Number(invoiceData.sgstAmount) || 0,
    igstAmount: Number(invoiceData.igstAmount) || 0,
    sacCode: invoiceData.sacCode || undefined,
    supplyType,
    lineItems,
    taxConfigurationComplete: invoiceData.taxConfigurationComplete,
    taxConfigurationIssues: invoiceData.taxConfigurationIssues,
  };
}

function inrPlain(amount: number): string {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function aggregatedServiceGst(gst: ServiceInvoiceGst) {
  const lines = gst.lineItems || [];
  if (!lines.length) return gst;
  const sum = (
    key: "taxableAmount" | "taxAmount" | "cgstAmount" | "sgstAmount" | "igstAmount",
  ) => lines.reduce((total, line) => total + (Number(line[key]) || 0), 0);
  const taxableValue = sum("taxableAmount");
  const taxAmount = sum("taxAmount");
  const cgstAmount = sum("cgstAmount");
  const sgstAmount = sum("sgstAmount");
  const igstAmount = sum("igstAmount");
  return {
    ...gst,
    taxableValue: taxableValue > 0 ? taxableValue : gst.taxableValue,
    taxAmount: taxAmount > 0 ? taxAmount : gst.taxAmount,
    cgstAmount: cgstAmount > 0 ? cgstAmount : gst.cgstAmount,
    sgstAmount: sgstAmount > 0 ? sgstAmount : gst.sgstAmount,
    igstAmount: igstAmount > 0 ? igstAmount : gst.igstAmount,
  };
}

/** Job-sheet `<tfoot>` rows (table with amount in last column). */
export function serviceGstJobSheetRows(
  invoiceData?: Parameters<typeof readServiceInvoiceGst>[0],
): string {
  const parsed = readServiceInvoiceGst(invoiceData);
  if (!parsed) return "";
  const gst = aggregatedServiceGst(parsed);
  const taxTreatment = gst.priceMode === "EXCLUSIVE" ? "added" : "included";
  const half = gst.taxPercent == null ? undefined : Number(gst.taxPercent) / 2;
  const halfRate = half == null ? "" : ` ${half}%`;
  const taxRows =
    gst.supplyType === "INTER" && gst.igstAmount > 0
      ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">IGST${gst.taxPercent == null ? "" : ` ${gst.taxPercent}%`} (${taxTreatment})</td><td style="text-align:right;">${inrPlain(gst.igstAmount)}</td></tr>`
      : gst.supplyType === "INTRA" && gst.taxAmount > 0
        ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">CGST${halfRate} (${taxTreatment})</td><td style="text-align:right;">${inrPlain(gst.cgstAmount)}</td></tr>
           <tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">SGST${halfRate} (${taxTreatment})</td><td style="text-align:right;">${inrPlain(gst.sgstAmount)}</td></tr>`
        : gst.taxAmount > 0
          ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">GST ${taxTreatment} · supply type pending</td><td style="text-align:right;">${inrPlain(gst.taxAmount)}</td></tr>`
          : "";
  return `
        ${gst.sacCode ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">SAC ${gst.sacCode}</td><td style="text-align:right;">—</td></tr>` : ""}
        ${gst.taxableValue > 0 ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">Taxable value</td><td style="text-align:right;">${inrPlain(gst.taxableValue)}</td></tr>` : ""}${taxRows}`;
}

/** Retail bill totals block (flex rows). */
export function serviceGstBillTotalsHtml(
  invoiceData?: Parameters<typeof readServiceInvoiceGst>[0],
): string {
  const parsed = readServiceInvoiceGst(invoiceData);
  if (!parsed) return "";
  const gst = aggregatedServiceGst(parsed);
  const taxTreatment = gst.priceMode === "EXCLUSIVE" ? "added" : "included";
  const row = (label: string, amount: number) =>
    `<div class="total-row"><span>${label}</span><span>₹${inrPlain(amount)}</span></div>`;
  const sacRow = gst.sacCode
    ? `<div class="total-row"><span>SAC</span><span>${gst.sacCode}</span></div>`
    : "";

  // No per-line snapshot: fall back to the stored invoice-level totals.
  if (!parsed.lineItems?.length) {
    const half = gst.taxPercent == null ? undefined : Number(gst.taxPercent) / 2;
    const halfRate = half == null ? "" : ` ${half}%`;
    const taxRows =
      gst.supplyType === "INTER" && gst.taxAmount > 0
        ? row(`IGST${gst.taxPercent == null ? "" : ` ${gst.taxPercent}%`} (${taxTreatment})`, gst.igstAmount)
        : gst.supplyType === "INTRA" && gst.taxAmount > 0
          ? row(`CGST${halfRate} (${taxTreatment})`, gst.cgstAmount) + row(`SGST${halfRate} (${taxTreatment})`, gst.sgstAmount)
          : gst.taxAmount > 0
            ? row(`GST ${taxTreatment} · supply type pending`, gst.taxAmount)
            : "";
    return `
    ${sacRow}
    ${gst.taxableValue > 0 ? row("Taxable value", gst.taxableValue) : ""}
    ${taxRows}`;
  }

  // Group configured lines by supply type × GST rate using the persisted
  // per-line breakdown. Lines without a configured rate (taxableAmount null)
  // are marked Pending in the items table and excluded here — no tax is
  // invented for them and the payable total is never altered.
  type GstGroup = {
    supplyType?: GstSupplyType;
    taxPercent?: number;
    taxableValue: number;
    taxAmount: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
  };
  const groups = new Map<string, GstGroup>();
  for (const line of parsed.lineItems) {
    if (line.taxableAmount == null) continue;
    const supplyType =
      line.supplyType === "INTER" || line.supplyType === "INTRA"
        ? line.supplyType
        : gst.supplyType;
    const taxPercent = line.taxPercent ?? gst.taxPercent;
    const key = `${supplyType || "UNKNOWN"}|${taxPercent ?? ""}`;
    const group = groups.get(key) || {
      supplyType,
      taxPercent,
      taxableValue: 0,
      taxAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
    };
    group.taxableValue += Number(line.taxableAmount) || 0;
    group.taxAmount += Number(line.taxAmount) || 0;
    group.cgstAmount += Number(line.cgstAmount) || 0;
    group.sgstAmount += Number(line.sgstAmount) || 0;
    group.igstAmount += Number(line.igstAmount) || 0;
    groups.set(key, group);
  }
  const groupList = [...groups.values()];
  const missingRate = parsed.lineItems.some((line) => line.taxableAmount == null);
  const warning =
    missingRate && parsed.lineItems.some((line) => Number(line.amount || line.grossAmount || Number(line.unitPrice || 0) * Number(line.quantity || 0) || 0) > 0)
      ? `<div class="gst-warning">Tax breakup incomplete — shown only for configured lines.</div>`
      : "";
  if (!groupList.length) return warning;

  const groupTaxRows = (group: GstGroup) => {
    if (group.supplyType === "INTER" && group.igstAmount > 0) {
      return row(`IGST${group.taxPercent == null ? "" : ` ${group.taxPercent}%`} ${taxTreatment}`, group.igstAmount);
    }
    if (group.supplyType === "INTRA" && group.taxAmount > 0) {
      const half = group.taxPercent == null ? undefined : Number(group.taxPercent) / 2;
      const rate = half == null ? "" : ` ${half}%`;
      return (
        row(`CGST${rate} ${taxTreatment}`, group.cgstAmount) +
        row(`SGST${rate} ${taxTreatment}`, group.sgstAmount)
      );
    }
    return group.taxAmount > 0
      ? row(`GST ${taxTreatment} · supply type pending`, group.taxAmount)
      : "";
  };

  const taxableSubtotal = groupList.reduce((sum, g) => sum + g.taxableValue, 0);
  return `
    ${row("Taxable subtotal", taxableSubtotal)}
    ${groupList.map(groupTaxRows).join("")}
    ${warning}`;
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Tax = Inclusive × Rate / (100 + Rate) */
export function extractInclusiveTax(inclusiveAmount: number, taxPercent: number) {
  const inclusive = Math.max(0, Number(inclusiveAmount) || 0);
  const rate = Math.max(0, Number(taxPercent) || 0);
  if (inclusive === 0 || rate === 0) {
    return { taxableAmount: roundMoney(inclusive), taxAmount: 0 };
  }
  const taxAmount = roundMoney((inclusive * rate) / (100 + rate));
  return { taxableAmount: roundMoney(inclusive - taxAmount), taxAmount };
}

export function breakdownGstInvoice(input: {
  lineItems: {
    description?: string;
    quantity: number;
    unitPrice: number;
    taxPercent?: number;
    hsn?: string;
    classificationType?: "HSN" | "SAC";
    discountAmount?: number;
  }[];
  taxPercent?: number;
  priceMode?: GstPriceMode;
  supplyType?: GstSupplyType;
}) {
  const fallbackRate = input.taxPercent == null ? undefined : Math.max(0, Number(input.taxPercent) || 0);
  const priceMode: GstPriceMode = input.priceMode === "EXCLUSIVE" ? "EXCLUSIVE" : "INCLUSIVE";
  const supplyType = input.supplyType;

  const lineItems = (input.lineItems || []).map((row) => {
    const quantity = Math.max(0.001, Number(row.quantity) || 1);
    const unitPrice = Math.max(0, Number(row.unitPrice) || 0);
    const grossBeforeDiscount = roundMoney(quantity * unitPrice);
    const lineGross = roundMoney(Math.max(0, grossBeforeDiscount - (Number(row.discountAmount) || 0)));
    const configuredRate = row.taxPercent == null ? fallbackRate : Math.max(0, Number(row.taxPercent) || 0);
    const taxConfigured = configuredRate != null;
    const taxPercent = configuredRate ?? 0;

    let taxableAmount: number | undefined;
    let taxAmount: number | undefined;
    let amount: number;

    if (!taxConfigured) {
      taxableAmount = undefined;
      taxAmount = undefined;
      amount = lineGross;
    } else if (priceMode === "EXCLUSIVE") {
      taxableAmount = lineGross;
      taxAmount = roundMoney((lineGross * taxPercent) / 100);
      amount = roundMoney(taxableAmount + taxAmount);
    } else {
      const extracted = extractInclusiveTax(lineGross, taxPercent);
      taxableAmount = extracted.taxableAmount;
      taxAmount = extracted.taxAmount;
      amount = lineGross;
    }

    const cgstAmount = taxAmount == null ? undefined : supplyType === "INTRA" ? roundMoney(taxAmount / 2) : supplyType === "INTER" ? 0 : undefined;
    const sgstAmount = taxAmount == null ? undefined : supplyType === "INTRA" ? roundMoney(taxAmount - cgstAmount!) : supplyType === "INTER" ? 0 : undefined;
    const igstAmount = taxAmount == null ? undefined : supplyType === "INTER" ? taxAmount : supplyType === "INTRA" ? 0 : undefined;

    return {
      description: String(row.description || "").trim() || "Item",
      quantity,
      unitPrice,
      amount,
      taxableAmount,
      taxAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      taxPercent: configuredRate,
      hsn: row.hsn,
      classificationType: row.classificationType,
      grossAmountBeforeDiscount: grossBeforeDiscount,
      discountAmount: Number(row.discountAmount) || 0,
      taxConfigurationComplete: lineGross <= 0 || taxConfigured,
      hsnConfigured: !!String(row.hsn || "").trim(),
      classificationIssues: lineGross > 0 && !row.hsn ? [`${row.description}: HSN/SAC classification requires configuration`] : [],
    };
  });

  const taxableValue = roundMoney(lineItems.reduce((sum, row) => sum + Number(row.taxableAmount || 0), 0));
  const taxAmount = roundMoney(lineItems.reduce((sum, row) => sum + Number(row.taxAmount || 0), 0));
  const totalAmount = roundMoney(lineItems.reduce((sum, row) => sum + row.amount, 0));
  const cgstAmount = supplyType === "INTRA" ? roundMoney(taxAmount / 2) : supplyType === "INTER" ? 0 : undefined;
  const sgstAmount = supplyType === "INTRA" ? roundMoney(taxAmount - cgstAmount!) : supplyType === "INTER" ? 0 : undefined;
  const igstAmount = supplyType === "INTER" ? taxAmount : supplyType === "INTRA" ? 0 : undefined;
  const rates = [...new Set(lineItems.map((row) => row.taxPercent).filter((rate): rate is number => rate != null))];

  return {
    priceMode,
    supplyType,
    taxPercent: rates.length === 1 ? rates[0] : undefined,
    lineItems,
    taxableValue,
    subtotal: taxableValue,
    taxAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalAmount,
    cgstRate: supplyType === "INTRA" && rates.length === 1 && rates[0] ? rates[0] / 2 : 0,
    sgstRate: supplyType === "INTRA" && rates.length === 1 && rates[0] ? rates[0] / 2 : 0,
    igstRate: supplyType === "INTER" && rates.length === 1 ? rates[0] : 0,
    hsnConfigured: lineItems.every((row) => row.taxConfigurationComplete || Number(row.amount || 0) <= 0),
    classificationIssues: lineItems.flatMap((row) => row.classificationIssues),
    taxConfigurationComplete:
      lineItems.every((row) => row.taxConfigurationComplete) &&
      (taxAmount <= 0 || supplyType != null),
    taxConfigurationIssues: lineItems.flatMap((row) => row.taxConfigurationComplete ? [] : [
      `${row.description}: GST rate or place-of-supply type requires configuration`,
    ]),
    ...(taxAmount > 0 && !supplyType ? { supplyTypeIssues: ["Place-of-supply type requires configuration"] } : {}),
  };
}

