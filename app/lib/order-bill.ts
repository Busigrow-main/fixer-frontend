import {
  breakdownGstInvoice,
  type GstPriceMode,
  type GstSupplyType,
} from "@/app/lib/gst";

export type BillLineItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  amount?: number;
  taxableAmount?: number;
  taxAmount?: number;
  taxPercent?: number;
  hsn?: string;
  classificationType?: "HSN" | "SAC";
  discountAmount?: number;
  discountEligible?: boolean;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  supplyType?: GstSupplyType;
  taxConfigurationComplete?: boolean;
};

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function normalizeBillLines(
  lineItems: Array<Partial<BillLineItem>> = [],
  fallbackQuantity = 1,
): BillLineItem[] {
  const defaultQuantity = Math.max(0.001, Number(fallbackQuantity) || 1);

  return lineItems.map((row) => {
    const quantity = Math.max(0.001, Number(row.quantity) || defaultQuantity);
    const unitPrice = Math.max(0, Number(row.unitPrice) || 0);

    return {
      description: String(row.description || "").trim() || "Item",
      quantity,
      unitPrice,
      amount: row.amount != null
        ? Number(row.amount) || 0
        : Math.round(quantity * unitPrice * 100) / 100,
      taxableAmount: row.taxableAmount,
      taxAmount: row.taxAmount,
      taxPercent: row.taxPercent,
      hsn: row.hsn,
      classificationType: row.classificationType,
      discountAmount: row.discountAmount,
      discountEligible: row.discountEligible,
      cgstAmount: row.cgstAmount,
      sgstAmount: row.sgstAmount,
      igstAmount: row.igstAmount,
      supplyType: row.supplyType,
      taxConfigurationComplete: row.taxConfigurationComplete,
    };
  });
}

/**
 * Bill totals for GST-inclusive catalog prices.
 * Grand total stays the displayed amount; GST is reverse-calculated (Rule 35).
 */
export function computeBillTotals(
  lineItems: BillLineItem[],
  taxPercent?: number,
  options?: {
    priceMode?: GstPriceMode;
    supplyType?: GstSupplyType;
  },
) {
  const invoice = breakdownGstInvoice({
    lineItems: normalizeBillLines(lineItems),
    taxPercent,
    priceMode: options?.priceMode ?? "INCLUSIVE",
    supplyType: options?.supplyType,
  });

  return {
    lineItems: invoice.lineItems,
    subtotal: invoice.subtotal,
    taxAmount: invoice.taxAmount,
    totalAmount: invoice.totalAmount,
    taxableValue: invoice.taxableValue,
    cgstAmount: invoice.cgstAmount,
    sgstAmount: invoice.sgstAmount,
    igstAmount: invoice.igstAmount,
    cgstRate: invoice.cgstRate,
    sgstRate: invoice.sgstRate,
    igstRate: invoice.igstRate,
    priceMode: invoice.priceMode,
    supplyType: invoice.supplyType,
    taxConfigurationComplete: invoice.taxConfigurationComplete,
    taxConfigurationIssues: invoice.taxConfigurationIssues,
  };
}

export function buildDefaultBillLines(order: any): BillLineItem[] {
  if (order.orderType === "appliance" && order.applianceItem) {
    const item = order.applianceItem;
    return normalizeBillLines([
      {
        description: item.modelNumber
          ? `${item.name} (${item.modelNumber})`
          : item.name,
        quantity: item.quantity ?? 1,
        unitPrice: Number(item.price) || 0,
        taxPercent: item.gstRatePercentAtPurchase,
        hsn: item.hsnCodeAtPurchase,
        classificationType: "HSN",
      },
    ]);
  }

  return normalizeBillLines((order.items ?? []).map((row: any) => {
    const part = row.partId;
    const pricePaise = typeof part?.price === "number" ? part.price : 0;
    return {
      description: part?.name || "Spare Part",
      quantity: row.quantity ?? 1,
      unitPrice: Math.round((pricePaise / 100) * 100) / 100,
      taxPercent: row.gstRatePercentAtPurchase ?? part?.gstRatePercent,
      hsn: row.hsnCodeAtPurchase ?? part?.hsnCode,
      classificationType: "HSN",
    };
  }));
}
