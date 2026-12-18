import { normalizeBillLines } from "@/app/lib/order-bill";

/** E-commerce style tax invoice (Flipkart / Amazon inspired) for print & PDF. */

import { breakdownGstInvoice } from "@/app/lib/gst";

export type InvoiceSoldBy = {
  name: string;
  address: string;
  gstin: string;
  pan: string;
  phone: string;
  email: string;
  website: string;
};

export type InvoiceSupplyType = "INTRA" | "INTER";

/** Default Sold By block — admin can override per order before posting. */
export const DEFAULT_INVOICE_SELLER: InvoiceSoldBy = {
  name: "Cool Air Refrigeration",
  address: "MLA Colony, Raja Bazar, Patna 800014, Bihar, India",
  gstin: "10AHKPR1007K2ZM",
  pan: "",
  phone: "+91 70047 71388",
  email: "grow@busigrow.in",
  website: "www.fixxer.in",
};

export function resolveInvoiceSeller(order: any): InvoiceSoldBy {
  const soldBy = order?.invoiceData?.soldBy || {};
  return {
    name: String(soldBy.name || DEFAULT_INVOICE_SELLER.name).trim() || DEFAULT_INVOICE_SELLER.name,
    address:
      String(soldBy.address || DEFAULT_INVOICE_SELLER.address).trim() ||
      DEFAULT_INVOICE_SELLER.address,
    // Older invoices may contain an explicitly empty GSTIN. Fall back to the
    // verified business GSTIN in that case so it appears on downloaded copies.
    gstin: String(soldBy.gstin || DEFAULT_INVOICE_SELLER.gstin).trim(),
    pan: String(soldBy.pan ?? DEFAULT_INVOICE_SELLER.pan).trim(),
    phone: String(soldBy.phone || DEFAULT_INVOICE_SELLER.phone).trim() || DEFAULT_INVOICE_SELLER.phone,
    email: String(soldBy.email || DEFAULT_INVOICE_SELLER.email).trim() || DEFAULT_INVOICE_SELLER.email,
    website:
      String(soldBy.website || DEFAULT_INVOICE_SELLER.website).trim() ||
      DEFAULT_INVOICE_SELLER.website,
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatOrderInr(amount: number): string {
  return `₹${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatInrPlain(amount: number): string {
  return Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Indian numbering — amount in words for invoice footer. */
function amountInWords(num: number): string {
  const n = Math.round(num * 100) / 100;
  const rupees = Math.floor(n);
  const paise = Math.round((n - rupees) * 100);

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function twoDigits(x: number): string {
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ` ${ones[x % 10]}` : ""}`.trim();
  }

  function threeDigits(x: number): string {
    if (x === 0) return "";
    if (x < 100) return twoDigits(x);
    return `${ones[Math.floor(x / 100)]} Hundred${x % 100 ? ` ${twoDigits(x % 100)}` : ""}`.trim();
  }

  function convertWhole(x: number): string {
    if (x === 0) return "Zero";
    const parts: string[] = [];
    const crore = Math.floor(x / 10000000);
    const lakh = Math.floor((x % 10000000) / 100000);
    const thousand = Math.floor((x % 100000) / 1000);
    const remainder = x % 1000;
    if (crore) parts.push(`${threeDigits(crore)} Crore`);
    if (lakh) parts.push(`${threeDigits(lakh)} Lakh`);
    if (thousand) parts.push(`${threeDigits(thousand)} Thousand`);
    if (remainder) parts.push(threeDigits(remainder));
    return parts.join(" ").trim();
  }

  let words = `${convertWhole(rupees)} Rupees`;
  if (paise > 0) words += ` and ${convertWhole(paise)} Paise`;
  return `${words} Only`;
}

type LineRow = {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  hsn?: string;
  taxableAmount?: number;
  taxAmount?: number;
  taxPercent?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  classificationType?: "HSN" | "SAC";
  taxConfigurationComplete?: boolean;
  supplyType?: InvoiceSupplyType;
};

function resolveLineItems(order: any): LineRow[] {
  const inv = order.invoiceData;
  if (inv?.lineItems?.length) {
    const applianceQuantity =
      order.orderType === "appliance" ? order.applianceItem?.quantity : 1;
    return normalizeBillLines(inv.lineItems, applianceQuantity).map((row) => ({
      description: row.description,
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      amount: row.amount ?? row.quantity * row.unitPrice,
      hsn: row.hsn,
      taxableAmount: row.taxableAmount,
      taxAmount: row.taxAmount,
      taxPercent: row.taxPercent,
      cgstAmount: row.cgstAmount,
      sgstAmount: row.sgstAmount,
      igstAmount: row.igstAmount,
      classificationType: row.classificationType,
      taxConfigurationComplete: row.taxConfigurationComplete,
      supplyType: row.supplyType,
    }));
  }
  if (order.orderType === "appliance" && order.applianceItem) {
    const a = order.applianceItem;
    const unit = Number(a.price) || 0;
    const qty = a.quantity ?? 1;
    return [
      {
        description: `${a.name}${a.modelNumber ? ` (${a.modelNumber})` : ""}`,
        quantity: qty,
        unitPrice: unit,
        amount: unit * qty,
        hsn: undefined,
      },
    ];
  }
  return (order.items ?? []).map((item: any) => {
    const pricePaise = typeof item.partId?.price === "number" ? item.partId.price : 0;
    const snapshotPrice = Number(item.priceAtPurchase);
    const unit = Number.isFinite(snapshotPrice) && snapshotPrice >= 0
      ? snapshotPrice
      : Math.round((pricePaise / 100) * 100) / 100;
    const qty = item.quantity ?? 1;
    return {
      description: item.partId?.name || "Spare Part",
      quantity: qty,
      unitPrice: unit,
      amount: unit * qty,
      hsn: item.hsnCodeAtPurchase,
    };
  });
}

/** Print tax invoice for spare-part or appliance shop orders. */
export function openOrderInvoice(order: any) {
  const orderId = order._id?.slice(-8).toUpperCase() || "N/A";
  const invoiceNo = `FX-${invoiceDateCode(order)}-${orderId}`;
  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
  const invoiceDate = order.invoiceData?.finalizedAt
    ? new Date(order.invoiceData.finalizedAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : orderDate;

  const customerName = escapeHtml(order.contactData?.name || "—");
  const customerPhone = escapeHtml(order.contactData?.phone || "—");
  const customerEmail = escapeHtml(order.contactData?.email || "");
  const address = escapeHtml(order.contactData?.address || "—");
  const orderTypeLabel =
    order.orderType === "appliance" ? "Appliance Enquiry" : "Spare Parts";

  const inv = order.invoiceData;
  const seller = resolveInvoiceSeller(order);
  const placeOfSupply = String(inv?.placeOfSupply || "").trim() || "Pending configuration";
  const inferredLineSupplyTypes = new Set(
    (inv?.lineItems || [])
      .map((line: any) => line.supplyType)
      .filter((type: unknown): type is InvoiceSupplyType => type === "INTRA" || type === "INTER"),
  );
  const supplyType: InvoiceSupplyType | undefined =
    inv?.supplyType === "INTER" || inv?.supplyType === "INTRA"
      ? inv.supplyType
      : Number(inv?.igstAmount) > 0
        ? "INTER"
        : Number(inv?.cgstAmount) > 0 || Number(inv?.sgstAmount) > 0
          ? "INTRA"
          : inferredLineSupplyTypes.size === 1
            ? [...inferredLineSupplyTypes][0]
            : undefined;
  const supplyTypeLabel = supplyType === "INTER"
    ? "Inter-State (IGST)"
    : supplyType === "INTRA"
      ? "Intra-State (CGST + SGST)"
      : "Pending place-of-supply configuration";

  const rawLines = resolveLineItems(order);
  const taxPercent = inv?.taxPercent == null ? undefined : Number(inv.taxPercent);
  const priceMode = inv?.priceMode === "EXCLUSIVE" ? "EXCLUSIVE" : "INCLUSIVE";
  const calculated = inv?.lineItems?.length ? null : breakdownGstInvoice({
    lineItems: rawLines,
    taxPercent,
    priceMode,
    supplyType,
  });
  const lines: LineRow[] = calculated
    ? calculated.lineItems.map((row, index) => ({ ...row, hsn: rawLines[index]?.hsn }))
    : rawLines;

  // Final invoices use their persisted per-line and aggregate snapshots.
  const subtotal = inv?.subtotal != null ? Number(inv.subtotal) : calculated?.taxableValue || 0;
  const taxAmount = inv?.taxAmount != null ? Number(inv.taxAmount) : calculated?.taxAmount || 0;
  const totalAmount = inv?.totalAmount != null ? Number(inv.totalAmount) : calculated?.totalAmount || 0;
  const isInter = supplyType === "INTER";
  const isIntra = supplyType === "INTRA";
  const cgstAmount = inv?.cgstAmount != null ? Number(inv.cgstAmount) : calculated?.cgstAmount || 0;
  const sgstAmount = inv?.sgstAmount != null ? Number(inv.sgstAmount) : calculated?.sgstAmount || 0;
  const igstAmount = inv?.igstAmount != null ? Number(inv.igstAmount) : calculated?.igstAmount || 0;
  const aggregateRate = inv?.taxPercent == null ? calculated?.taxPercent : Number(inv.taxPercent);
  const taxConfigurationIncomplete =
    inv?.taxConfigurationComplete === false ||
    lines.some((line) => line.taxConfigurationComplete === false) ||
    (taxAmount > 0 && !supplyType);

  const isPaid = order.paymentStatus === "PAID" || order.isBilled;
  const paymentMode = isPaid ? "Paid" : "Pending";

  const itemsHtml = lines
    .map((row, index) => {
      if (isInter) {
        const rate = row.taxPercent;
        return `
        <tr>
          <td class="c">${index + 1}</td>
          <td class="l">${escapeHtml(row.description)}</td>
          <td class="c">${escapeHtml(row.hsn || "—")}</td>
          <td class="c">${row.quantity}</td>
          <td class="r">${formatInrPlain(row.unitPrice)}</td>
          <td class="r">${row.taxableAmount == null ? "—" : formatInrPlain(row.taxableAmount)}</td>
          <td class="c">${rate == null ? "—" : `${rate}%`}</td>
          <td class="r">${row.igstAmount == null ? "—" : formatInrPlain(row.igstAmount)}</td>
          <td class="r b">${formatInrPlain(row.amount)}</td>
        </tr>`;
      }

      if (!isIntra) {
        return `
        <tr>
          <td class="c">${index + 1}</td>
          <td class="l">${escapeHtml(row.description)}</td>
          <td class="c">${escapeHtml(row.hsn || "—")}</td>
          <td class="c">${row.quantity}</td>
          <td class="r">${formatInrPlain(row.unitPrice)}</td>
          <td class="r">${row.taxableAmount == null ? "—" : formatInrPlain(row.taxableAmount)}</td>
          <td class="c">${row.taxPercent == null ? "—" : `${row.taxPercent}%`}</td>
          <td class="r">${row.taxAmount == null ? "—" : formatInrPlain(row.taxAmount)}</td>
          <td class="r b">${formatInrPlain(row.amount)}</td>
        </tr>`;
      }

      return `
        <tr>
          <td class="c">${index + 1}</td>
          <td class="l">${escapeHtml(row.description)}</td>
          <td class="c">${escapeHtml(row.hsn || "—")}</td>
          <td class="c">${row.quantity}</td>
          <td class="r">${formatInrPlain(row.unitPrice)}</td>
          <td class="r">${row.taxableAmount == null ? "—" : formatInrPlain(row.taxableAmount)}</td>
          <td class="c">${row.taxPercent == null ? "—" : `${row.taxPercent / 2}%`}</td>
          <td class="r">${row.cgstAmount == null ? "—" : formatInrPlain(row.cgstAmount)}</td>
          <td class="c">${row.taxPercent == null ? "—" : `${row.taxPercent / 2}%`}</td>
          <td class="r">${row.sgstAmount == null ? "—" : formatInrPlain(row.sgstAmount)}</td>
          <td class="r b">${formatInrPlain(row.amount)}</td>
        </tr>`;
    })
    .join("");

  const taxHeadings = isInter
    ? `<th style="width:44px">IGST</th>
          <th style="width:64px">Amt (₹)</th>`
    : isIntra
      ? `<th style="width:44px">CGST</th>
          <th style="width:64px">Amt (₹)</th>
          <th style="width:44px">SGST</th>
          <th style="width:64px">Amt (₹)</th>`
      : `<th style="width:44px">GST %</th>
          <th style="width:64px">GST Amt (₹)</th>`;

  const rateLabel = aggregateRate == null ? "" : ` @ ${aggregateRate}%`;
  const taxSummaryRows = taxAmount > 0
    ? isInter
      ? `<tr><td>IGST${rateLabel} (included)</td><td>₹${formatInrPlain(igstAmount)}</td></tr>
        <tr><td>Total GST included</td><td>₹${formatInrPlain(taxAmount)}</td></tr>`
      : isIntra
        ? `<tr><td>CGST${aggregateRate == null ? "" : ` @ ${aggregateRate / 2}%`} (included)</td><td>₹${formatInrPlain(cgstAmount)}</td></tr>
          <tr><td>SGST${aggregateRate == null ? "" : ` @ ${aggregateRate / 2}%`} (included)</td><td>₹${formatInrPlain(sgstAmount)}</td></tr>
          <tr><td>Total GST included</td><td>₹${formatInrPlain(taxAmount)}</td></tr>`
        : `<tr><td>GST included · supply type pending</td><td>₹${formatInrPlain(taxAmount)}</td></tr>`
    : taxConfigurationIncomplete
      ? `<tr><td colspan="2" style="color:#a16207">GST details pending verified rate or HSN/SAC configuration for some lines.</td></tr>`
      : `<tr><td>Total GST included</td><td>₹0.00</td></tr>`;

  const emptyCols = isIntra ? 11 : 9;
  const gstinRow = seller.gstin
    ? `<p><strong>GSTIN:</strong> ${escapeHtml(seller.gstin)}</p>`
    : `<p><strong>GSTIN:</strong> —</p>`;
  const panRow = seller.pan
    ? `<p><strong>PAN:</strong> ${escapeHtml(seller.pan)}</p>`
    : `<p><strong>PAN:</strong> —</p>`;
  const inclusiveNote =
    priceMode === "INCLUSIVE"
      ? `<p style="font-size:10px;color:#565959;margin:0 0 10px;">Price inclusive of GST. Taxable value and available GST details are shown below; the grand total is the final amount payable.</p>`
      : "";

  const notesBlock = inv?.notes
    ? `<div class="notes"><strong>Remarks:</strong> ${escapeHtml(inv.notes)}</div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Tax Invoice ${invoiceNo}</title>
<style>
  * { box-sizing: border-box; }
  @page { size: A4; margin: 12mm; }
  body {
    margin: 0;
    padding: 0;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11px;
    color: #212121;
    background: #fff;
    line-height: 1.45;
  }
  .no-print {
    padding: 12px 16px;
    background: #f1f3f6;
    border-bottom: 1px solid #e0e0e0;
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .no-print button {
    padding: 8px 20px;
    font-size: 13px;
    font-weight: 600;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  .btn-primary { background: #2874f0; color: #fff; }
  .btn-secondary { background: #fff; color: #212121; border: 1px solid #d4d5d9 !important; }
  .page { padding: 16px 20px 24px; max-width: 210mm; margin: 0 auto; }
  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2px solid #212121;
    padding-bottom: 12px;
    margin-bottom: 16px;
  }
  .brand { font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }
  .brand span { color: #c8102e; }
  .doc-title { text-align: right; }
  .doc-title h1 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .doc-title .sub { font-size: 11px; color: #565959; margin-top: 4px; }
  .badge-paid {
    display: inline-block;
    margin-top: 8px;
    padding: 3px 10px;
    background: #e7f8ee;
    color: #108934;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    border: 1px solid #b7ebc6;
    border-radius: 2px;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 16px;
  }
  .meta-box {
    border: 1px solid #d4d5d9;
    padding: 10px 12px;
    background: #fafafa;
  }
  .meta-box h3 {
    margin: 0 0 8px;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #878787;
    border-bottom: 1px solid #e0e0e0;
    padding-bottom: 6px;
  }
  .meta-box p { margin: 3px 0; font-size: 11px; }
  .meta-box .name { font-weight: 700; font-size: 12px; color: #212121; }
  .invoice-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1px;
    background: #d4d5d9;
    border: 1px solid #d4d5d9;
    margin-bottom: 16px;
  }
  .invoice-meta div {
    background: #fff;
    padding: 8px 10px;
  }
  .invoice-meta label {
    display: block;
    font-size: 9px;
    text-transform: uppercase;
    color: #878787;
    font-weight: 600;
    margin-bottom: 2px;
  }
  .invoice-meta strong { font-size: 11px; }
  table.items {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 12px;
    font-size: 10px;
  }
  table.items th {
    background: #f0f0f0;
    border: 1px solid #d4d5d9;
    padding: 8px 6px;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 9px;
    color: #565959;
    text-align: center;
  }
  table.items td {
    border: 1px solid #e0e0e0;
    padding: 8px 6px;
    vertical-align: top;
  }
  table.items td.l { text-align: left; }
  table.items td.c { text-align: center; }
  table.items td.r { text-align: right; white-space: nowrap; }
  table.items td.b { font-weight: 700; }
  table.items tbody tr:nth-child(even) { background: #fafafa; }
  .summary-wrap {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 16px;
  }
  table.summary {
    width: 320px;
    border-collapse: collapse;
    font-size: 11px;
  }
  table.summary td {
    padding: 6px 10px;
    border: 1px solid #e0e0e0;
  }
  table.summary td:first-child { color: #565959; }
  table.summary td:last-child { text-align: right; font-weight: 600; }
  table.summary tr.grand td {
    background: #212121;
    color: #fff;
    font-size: 13px;
    font-weight: 700;
    border-color: #212121;
  }
  .amount-words {
    border: 1px dashed #d4d5d9;
    padding: 10px 12px;
    margin-bottom: 16px;
    font-size: 11px;
    background: #fffde7;
  }
  .amount-words strong { color: #212121; }
  .notes {
    font-size: 10px;
    color: #565959;
    margin-bottom: 16px;
    padding: 8px 10px;
    background: #f9f9f9;
    border-left: 3px solid #2874f0;
  }
  .footer {
    border-top: 1px solid #d4d5d9;
    padding-top: 12px;
    font-size: 9px;
    color: #878787;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .footer h4 {
    margin: 0 0 6px;
    font-size: 9px;
    text-transform: uppercase;
    color: #565959;
  }
  .sign {
    margin-top: 24px;
    text-align: right;
  }
  .sign .line {
    display: inline-block;
    border-top: 1px solid #212121;
    min-width: 180px;
    padding-top: 4px;
    font-size: 10px;
    font-weight: 600;
  }
  @media print {
    .no-print { display: none !important; }
    .page { padding: 0; max-width: none; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="no-print">
    <button class="btn-primary" onclick="window.print()">Print / Save as PDF</button>
    <button class="btn-secondary" onclick="window.close()">Close</button>
    <span style="font-size:12px;color:#565959;">Use &quot;Save as PDF&quot; in the print dialog for a PDF copy.</span>
  </div>

  <div class="page">
    <div class="top-bar">
      <div class="brand">Fixx<span>er</span></div>
      <div class="doc-title">
        <h1>Tax Invoice</h1>
        <div class="sub">Original for Recipient</div>
        ${isPaid ? '<div class="badge-paid">Payment Received</div>' : ""}
      </div>
    </div>

    <div class="invoice-meta">
      <div><label>Invoice Number</label><strong>${invoiceNo}</strong></div>
      <div><label>Order ID</label><strong>${orderId}</strong></div>
      <div><label>Invoice Date</label><strong>${invoiceDate}</strong></div>
      <div><label>Order Date</label><strong>${orderDate}</strong></div>
      <div><label>Order Type</label><strong>${orderTypeLabel}</strong></div>
      <div><label>Payment Status</label><strong>${paymentMode}</strong></div>
      <div><label>Place of Supply</label><strong>${escapeHtml(placeOfSupply)}</strong></div>
      <div><label>Supply Type</label><strong>${escapeHtml(supplyTypeLabel)}</strong></div>
    </div>

    <div class="meta-grid">
      <div class="meta-box">
        <h3>Sold By</h3>
        <p class="name">${escapeHtml(seller.name)}</p>
        <p>${escapeHtml(seller.address)}</p>
        ${gstinRow}
        ${panRow}
        <p>Phone: ${escapeHtml(seller.phone)}</p>
        <p>Email: ${escapeHtml(seller.email)}</p>
      </div>
      <div class="meta-box">
        <h3>Bill To / Ship To</h3>
        <p class="name">${customerName}</p>
        <p>${address}</p>
        <p>Phone: ${customerPhone}</p>
        ${customerEmail ? `<p>Email: ${customerEmail}</p>` : ""}
        ${
          order.contactData?.preferredDate
            ? `<p><strong>Preferred visit:</strong> ${escapeHtml(order.contactData.preferredDate)}${order.contactData.preferredTime ? ` ${escapeHtml(order.contactData.preferredTime)}` : ""}</p>`
            : ""
        }
      </div>
    </div>

    ${inclusiveNote}
    <table class="items">
      <thead>
        <tr>
          <th style="width:28px">#</th>
          <th style="text-align:left">Description</th>
          <th style="width:48px">HSN</th>
          <th style="width:36px">Qty</th>
          <th style="width:72px">Unit Price (₹)</th>
          <th style="width:80px">Taxable (₹)</th>
          ${taxHeadings}
          <th style="width:72px">Total (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml || `<tr><td colspan="${emptyCols}" style="text-align:center;padding:20px;">No line items</td></tr>`}
      </tbody>
    </table>

    <div class="summary-wrap">
      <table class="summary">
        <tr><td>Taxable Value</td><td>₹${formatInrPlain(subtotal)}</td></tr>
        ${taxSummaryRows}
        <tr class="grand"><td>Grand Total${priceMode === "INCLUSIVE" ? " (incl. GST)" : ""}</td><td>₹${formatInrPlain(totalAmount)}</td></tr>
      </table>
    </div>

    <div class="amount-words">
      <strong>Amount in words:</strong> ${amountInWords(totalAmount)}
    </div>

    ${notesBlock}

    <div class="footer">
      <div>
        <h4>Declaration</h4>
        <p>We declare that this invoice shows the actual price of the goods/services described and that all particulars are true and correct. This is a computer-generated invoice and does not require a physical signature unless stamped by the seller.</p>
        <p style="margin-top:8px;">Subject to Patna, Bihar jurisdiction. E. &amp; O.E.</p>
      </div>
      <div>
        <h4>Customer Support</h4>
        <p>${escapeHtml(seller.website)} · ${escapeHtml(seller.email)}</p>
        <p>${escapeHtml(seller.phone)}</p>
        <p style="margin-top:8px;">For returns, warranty, or service queries, quote Invoice <strong>${invoiceNo}</strong> and Order <strong>${orderId}</strong>.</p>
      </div>
    </div>

    <div class="sign">
      <div class="line">For ${escapeHtml(seller.name)}</div>
      <div style="font-size:9px;color:#878787;margin-top:4px;">Authorised Signatory</div>
    </div>
  </div>
</body>
</html>`;

  const printWindow = window.open("", "_blank", "width=920,height=1100");
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
  } else {
    window.alert("Please allow popups for this site to view or download the invoice.");
  }
}

function invoiceDateCode(order: { invoiceData?: { finalizedAt?: string }; createdAt?: string }): string {
  const d = order.invoiceData?.finalizedAt
    ? new Date(order.invoiceData.finalizedAt)
    : order.createdAt
      ? new Date(order.createdAt)
      : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}
