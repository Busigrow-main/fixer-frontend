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

/** Job-sheet `<tfoot>` rows (table with amount in last column). */
export function serviceGstJobSheetRows(
  invoiceData?: Parameters<typeof readServiceInvoiceGst>[0],
): string {
  const gst = readServiceInvoiceGst(invoiceData);
  if (!gst) return "";
  const snapshotRows = (gst.lineItems || []).flatMap((line) => {
    const description = line.description || "Invoice line";
    const classification = line.classificationCode
      ? ` · ${line.classificationType || "HSN/SAC"} ${line.classificationCode}`
      : "";
    if (line.taxableAmount == null) {
      return [`<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">${description}${classification} · GST configuration pending</td><td style="text-align:right;">—</td></tr>`];
    }
    const rows = [`<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">${description}${classification} · Taxable value</td><td style="text-align:right;">${inrPlain(Number(line.taxableAmount))}</td></tr>`];
    const lineSupplyType =
      line.supplyType === "INTER" || line.supplyType === "INTRA"
        ? line.supplyType
        : gst.supplyType;
    const rateLabel = line.taxPercent == null ? "" : ` ${Number(line.taxPercent) / (lineSupplyType === "INTER" ? 1 : 2)}%`;
    if (lineSupplyType === "INTER" && Number(line.igstAmount) > 0) {
      rows.push(`<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">IGST${rateLabel} (included)</td><td style="text-align:right;">${inrPlain(Number(line.igstAmount))}</td></tr>`);
    } else if (lineSupplyType === "INTRA" && Number(line.taxAmount) > 0) {
      rows.push(`<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">CGST${rateLabel} (included)</td><td style="text-align:right;">${inrPlain(Number(line.cgstAmount))}</td></tr>`);
      rows.push(`<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">SGST${rateLabel} (included)</td><td style="text-align:right;">${inrPlain(Number(line.sgstAmount))}</td></tr>`);
    } else if (Number(line.taxAmount) > 0) {
      rows.push(`<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">GST included · supply type pending</td><td style="text-align:right;">${inrPlain(Number(line.taxAmount))}</td></tr>`);
    }
    return rows;
  });
  const rows = snapshotRows.length
    ? snapshotRows.join("")
    : `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">Taxable value</td><td style="text-align:right;">${inrPlain(gst.taxableValue)}</td></tr>
       ${gst.supplyType === "INTER"
         ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">IGST${gst.taxPercent == null ? "" : ` ${gst.taxPercent}%`} (included)</td><td style="text-align:right;">${inrPlain(gst.igstAmount)}</td></tr>`
         : gst.supplyType === "INTRA"
           ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">CGST (included)</td><td style="text-align:right;">${inrPlain(gst.cgstAmount)}</td></tr>
              <tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">SGST (included)</td><td style="text-align:right;">${inrPlain(gst.sgstAmount)}</td></tr>`
           : `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">GST included · supply type pending</td><td style="text-align:right;">${inrPlain(gst.taxAmount)}</td></tr>`}`;
  const configurationNote = gst.taxConfigurationComplete === false
    ? `<tr><td colspan="6" style="text-align:right;color:#a16207;">Some lines need GST rate, HSN/SAC, or place-of-supply configuration.</td></tr>`
    : "";
  return `
        ${gst.sacCode ? `<tr><td colspan="5" style="border-left:none;text-align:right;" class="lbl">SAC ${gst.sacCode}</td><td style="text-align:right;">—</td></tr>` : ""}
        ${rows}${configurationNote}`;
}

/** Retail bill totals block (flex rows). */
export function serviceGstBillTotalsHtml(
  invoiceData?: Parameters<typeof readServiceInvoiceGst>[0],
): string {
  const gst = readServiceInvoiceGst(invoiceData);
  if (!gst) return "";
  const snapshotRows = (gst.lineItems || []).flatMap((line) => {
    const title = `${line.description || "Invoice line"}${line.classificationCode ? ` · ${line.classificationType || "HSN/SAC"} ${line.classificationCode}` : ""}`;
    const lineLabel = gst.lineItems?.length === 1 ? "" : `${title} · `;
    if (line.taxableAmount == null) {
      return [`<div class="total-row"><span>${title} · GST configuration pending</span><span>—</span></div>`];
    }
    const rows = [`<div class="total-row"><span>${lineLabel}Taxable value</span><span>₹${inrPlain(Number(line.taxableAmount))}</span></div>`];
    const lineSupplyType =
      line.supplyType === "INTER" || line.supplyType === "INTRA"
        ? line.supplyType
        : gst.supplyType;
    if (lineSupplyType === "INTER" && Number(line.igstAmount) > 0) {
      rows.push(`<div class="total-row"><span>${lineLabel}IGST${line.taxPercent == null ? "" : ` ${line.taxPercent}%`} included</span><span>₹${inrPlain(Number(line.igstAmount))}</span></div>`);
    } else if (lineSupplyType === "INTRA" && Number(line.taxAmount) > 0) {
      const half = line.taxPercent == null ? undefined : Number(line.taxPercent) / 2;
      rows.push(`<div class="total-row"><span>${lineLabel}CGST${half == null ? "" : ` ${half}%`} included</span><span>₹${inrPlain(Number(line.cgstAmount))}</span></div>`);
      rows.push(`<div class="total-row"><span>${lineLabel}SGST${half == null ? "" : ` ${half}%`} included</span><span>₹${inrPlain(Number(line.sgstAmount))}</span></div>`);
    } else if (Number(line.taxAmount) > 0) {
      rows.push(`<div class="total-row"><span>${lineLabel}GST included · supply type pending</span><span>₹${inrPlain(Number(line.taxAmount))}</span></div>`);
    }
    return rows;
  });
  if (snapshotRows.length) {
    return `${snapshotRows.join("")}${gst.taxConfigurationComplete === false ? `<div class="total-row"><span>GST configuration</span><span>Pending for some lines</span></div>` : ""}`;
  }
  const taxRows =
    gst.supplyType === "INTER"
      ? `<div class="total-row"><span>IGST${gst.taxPercent == null ? "" : ` ${gst.taxPercent}%`} (included)</span><span>₹${inrPlain(gst.igstAmount)}</span></div>`
      : gst.supplyType === "INTRA"
        ? `<div class="total-row"><span>CGST (included)</span><span>₹${inrPlain(gst.cgstAmount)}</span></div>
          <div class="total-row"><span>SGST (included)</span><span>₹${inrPlain(gst.sgstAmount)}</span></div>`
        : `<div class="total-row"><span>GST included · supply type pending</span><span>₹${inrPlain(gst.taxAmount)}</span></div>`;
  return `
    ${gst.sacCode ? `<div class="total-row"><span>SAC</span><span>${gst.sacCode}</span></div>` : ""}
    ${gst.taxableValue > 0 ? `<div class="total-row"><span>Taxable value</span><span>₹${inrPlain(gst.taxableValue)}</span></div>` : ""}
    ${gst.taxAmount > 0 ? taxRows : ""}
    ${gst.taxConfigurationComplete === false ? `<div class="total-row"><span>GST configuration</span><span>Pending for some lines</span></div>` : ""}`;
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
      taxConfigurationComplete: lineGross <= 0 || (taxConfigured && !!String(row.hsn || "").trim()),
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
    taxConfigurationComplete:
      lineItems.every((row) => row.taxConfigurationComplete) &&
      (taxAmount <= 0 || supplyType != null),
    taxConfigurationIssues: [
      ...lineItems.flatMap((row) => row.taxConfigurationComplete ? [] : [
        `${row.description}: GST rate or HSN/SAC classification requires configuration`,
      ]),
      ...(taxAmount > 0 && !supplyType ? ["Place-of-supply type requires configuration"] : []),
    ],
  };
}
