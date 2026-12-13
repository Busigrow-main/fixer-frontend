import {
  readServiceInvoiceGst,
  serviceGstBillTotalsHtml,
  serviceGstJobSheetRows,
} from "@/app/lib/gst";

/**
 * Generates a printable job sheet HTML document and opens it in a new window.
 * Completely standalone — no Next.js routing, no auth context dependency.
 * Optimised to fit on a SINGLE A4 page when printed / saved as PDF.
 */
export function openJobSheet(booking: any) {
  const requestNo = booking._id?.slice(-8).toUpperCase() || "N/A";
  const fullId = booking._id || "";
  const createdDate = booking.createdAt
    ? new Date(booking.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "N/A";
  const createdTime = booking.createdAt
    ? new Date(booking.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : "N/A";
  const serviceName = booking.serviceId?.name || "Appliance Repair";
  const serviceTitle = booking.serviceId?.title || serviceName;
  const customerName = booking.userId?.fullName || "—";
  const customerPhone = booking.contactPhone || booking.userId?.phone || "—";
  const customerEmail = booking.userId?.email || "—";
  const address = booking.addressData?.text || "—";
  const pincode = booking.addressData?.zip || "—";
  const description = booking.description || "";

  const brand = booking.productDetails?.brand || "—";
  const modelNo = booking.productDetails?.modelNumber || "—";
  const serialNo = booking.productDetails?.serialNumber || "—";
  const serviceType = booking.serviceType || "REPAIR";

  const techName = booking.technicianId?.name || "—";
  const visits = booking.visits || [];
  const v1 = visits.find((v: any) => v.visitOrder === 1) || {};
  const v2 = visits.find((v: any) => v.visitOrder === 2) || {};
  
  const allParts = visits.flatMap((v: any) => v.partsUsed || []);
  const partsHtml = allParts.map((p: any) => {
    const rawPrice = p.sparePartId?.price || "0";
    const numericPrice = p.cost || parseFloat(String(rawPrice).match(/(\d+)/)?.[1] || "0");
    const subtotal = numericPrice * (p.quantity || 1);
    const serial = p.serialNumber || "";
    
    return `
    <tr>
      <td class="lbl">${p.isThirdParty ? 'EXT' : p.sparePartId?.partNumber || ''}</td>
      <td>${p.isThirdParty ? p.partName : p.sparePartId?.name || p.partName || ''}${serial ? `<br><span class="lbl">S/N: ${serial}</span>` : ''}</td>
      <td>${p.isThirdParty ? (p.vendor || '') : (p.sparePartId?.manufacturer || '')}${p.installedAt ? `<br><span class="lbl">Installed: ${new Date(p.installedAt).toLocaleDateString('en-IN')}</span>` : ''}</td>
      <td style="text-align:center;">${p.quantity || 1}</td>
      <td style="text-align:right;">${numericPrice}</td>
      <td style="text-align:right;">${subtotal.toFixed(2)}</td>
    </tr>`;
  }).join("") || `
    <tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>
    <tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>
    <tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>
  `;
  const invoiceAmount = booking.invoiceData?.totalAmount ? `INR ${booking.invoiceData.totalAmount}` : "____________";
  const gst = readServiceInvoiceGst(booking.invoiceData);
  const sacCode = gst?.sacCode;
  const gstFootRows = serviceGstJobSheetRows(booking.invoiceData);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Job Sheet — #${requestNo}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 9.5px; line-height: 1.25; color: #1a1a1a; background: #fff; }

  @media print {
    body { background: #fff; }
    .no-print { display: none !important; }
    @page { size: A4; margin: 6mm; }
  }

  .bar {
    background: #111; color: #fff; padding: 10px 20px;
    display: flex; align-items: center; justify-content: space-between;
  }
  .bar span { font-size: 14px; color: #ccc; }
  .bb {
    padding: 6px 16px; border-radius: 4px; border: none;
    font-size: 13px; font-weight: 600; cursor: pointer;
    margin-left: 10px;
  }
  .bp { background: #e0133a; color: #fff; }
  .bs { background: #333; color: #fff; border: 1px solid #555; }

  .page {
    padding: 10px;
    max-width: 210mm;
    margin: 0 auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #333;
  }
  
  th, td {
    border: 1px solid #333;
    padding: 3px 5px;
    vertical-align: top;
  }

  .no-border-table td {
    border: none;
    padding: 1px 0;
  }

  .logo-text {
    font-size: 22px;
    font-weight: 800;
    letter-spacing: -0.5px;
  }
  .logo-text span { color: #e0133a; }

  .flex-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .lbl {
    color: #4a4a4a;
    font-size: 8.5px;
  }

</style>
</head>
<body>
  <div class="bar no-print">
    <span>Job Sheet — #${requestNo}</span>
    <div>
      <button class="bb bp" onclick="window.print()">Print</button>
      <button class="bb bs" onclick="window.close()">Close</button>
    </div>
  </div>

  <div class="page">
    <!-- Header row -->
    <table>
      <tr>
        <td style="width:25%; text-align:center; vertical-align:middle; padding:10px;">
          <div class="logo-text">Fixx<span>er</span></div>
        </td>
        <td style="width:50%; text-align:center; padding:8px;">
          <strong style="font-size: 12px; letter-spacing: 0.5px;">AUTHORISED SERVICE PROVIDER</strong><br>
          <span style="font-size: 10px; font-weight: bold;">COOL AIR REFRIGERATION</span><br>
          <span style="color:#444;">MLA Colony, Raja Bazar, Patna 800014, Bihar, India<br>
          GSTIN: 10AHKPR1007K2ZM | +91 70047 71388</span>
        </td>
        <td style="width:25%; font-size:9px;">
          <table class="no-border-table">
            <tr><td class="lbl">Service Request Type:</td><td>Breakdown</td></tr>
            <tr><td class="lbl">Source:</td><td>Phone</td></tr>
            <tr><td class="lbl">Customer Type:</td><td>Normal</td></tr>
            <tr><td class="lbl">Dealer Name:</td><td></td></tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Product & Request Info -->
    <table style="border-top:none;">
      <tr>
        <td style="width:33.3%;">
          <table class="no-border-table" style="font-size:9px;">
            <tr><td class="lbl">Preferred Date:</td><td></td></tr>
            <tr><td class="lbl">Preferred Time:</td><td></td></tr>
            <tr><td class="lbl">Product Category:</td><td style="font-weight:bold;">${serviceName.toUpperCase()}</td></tr>
            <tr><td class="lbl">Product Sub Category:</td><td>${serviceTitle}</td></tr>
            <tr><td class="lbl">Brand:</td><td style="font-weight:bold;">${brand}</td></tr>
            <tr><td class="lbl">Model Number:</td><td>${modelNo}</td></tr>
            <tr><td class="lbl">Serial Number:</td><td>${serialNo}</td></tr>
            <tr><td class="lbl">Date of Purchase:</td><td></td></tr>
          </table>
        </td>
        <td style="width:33.3%;">
          <table class="no-border-table" style="font-size:9px;">
            <tr><td class="lbl">Service Request No:</td><td style="font-weight:bold; font-size:10px;">${requestNo}</td></tr>
            <tr><td class="lbl">Date:</td><td>${createdDate}</td></tr>
            <tr><td class="lbl">Time:</td><td>${createdTime}</td></tr>
            <tr><td class="lbl">Service Type:</td><td>Service under Contract</td></tr>
          </table>
        </td>
        <td style="width:33.4%;">
          <table class="no-border-table" style="font-size:9px;">
            <tr><td class="lbl" style="width:85px;">Asset:</td><td>${booking.jobDetails?.asset || ""}</td></tr>
            <tr><td class="lbl">Warranty Code & Desc:</td><td>${booking.jobDetails?.warrantyCode || ""} ${booking.jobDetails?.warrantyDesc ? `- ${booking.jobDetails.warrantyDesc}` : ""}</td></tr>
            <tr><td class="lbl">Sale Date:</td><td>${booking.jobDetails?.assetSaleDate || ""}</td></tr>
            <tr><td class="lbl">Expiry Date:</td><td>${booking.jobDetails?.assetExpiryDate || ""}</td></tr>
            <tr><td class="lbl">Contract Code & Desc:</td><td>${booking.jobDetails?.contractCode || ""} ${booking.jobDetails?.contractDesc ? `- ${booking.jobDetails.contractDesc}` : ""}</td></tr>
            <tr><td class="lbl">Start Date:</td><td>${booking.jobDetails?.contractStartDate || ""}</td></tr>
            <tr><td class="lbl">Expiry Date:</td><td>${booking.jobDetails?.contractExpiryDate || ""}</td></tr>
            <tr><td class="lbl">Visit Category:</td><td>${booking.jobDetails?.visitCategory || ""}</td></tr>
            <tr><td class="lbl">Invoice Number:</td><td>${booking.jobDetails?.invoiceNumber || ""}</td></tr>
            <tr><td class="lbl">SAC / GST:</td><td>${sacCode ? `SAC ${sacCode} · ` : "Classification pending · "}${gst?.taxPercent == null ? gst?.taxConfigurationComplete === false ? "GST configuration pending" : "GST rates shown per line" : `${gst.taxPercent}% included`}</td></tr>
            <tr><td class="lbl">UID No:</td><td style="font-size:8px; word-break:break-all;">${fullId}</td></tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Customer Info -->
    <table style="border-top:none;">
      <tr>
        <td>
          <table class="no-border-table" style="font-size:9.5px; width:100%;">
            <tr><td class="lbl" style="width:110px;">Name of Customer:</td><td style="font-weight:bold;">${customerName}</td></tr>
            <tr><td class="lbl">Account Address:</td><td>${address}</td></tr>
            <tr><td class="lbl">Pincode:</td><td>${pincode}</td></tr>
            <tr>
              <td colspan="2">
                <span class="lbl">Customer Contact:</span> <strong style="margin-right:20px;">${customerPhone}</strong>
                <span class="lbl">Customer calling No:</span> <strong style="margin-right:20px;">${customerPhone}</strong>
                <span class="lbl">Alternate Phone:</span>
              </td>
            </tr>
            <tr><td class="lbl">Nature of Complaint:</td><td>${description || '—'}</td></tr>
            <tr><td class="lbl">Special Instructions:</td><td></td></tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Job Details (Primary Findings) -->
    <table style="border-top:none;">
      <tr>
        <td style="width:50%;">
          <div class="lbl" style="margin-bottom:4px; font-weight:bold;">DIAGNOSIS / PROBLEM FOUND:</div>
          <div style="font-size:10px; min-height:30px;">${booking.jobDetails?.diagnosis || '—'}</div>
        </td>
        <td style="width:50%;">
          <div class="lbl" style="margin-bottom:4px; font-weight:bold;">WORK DONE / ACTION TAKEN:</div>
          <div style="font-size:10px; min-height:30px;">${booking.jobDetails?.workDone || '—'}</div>
        </td>
      </tr>
      <tr>
        <td colspan="2">
          <div class="lbl" style="margin-bottom:4px; font-weight:bold;">RECOMMENDATIONS & NOTES:</div>
          <div style="font-size:10px;">${booking.jobDetails?.recommendations || '—'}</div>
        </td>
      </tr>
    </table>

    <!-- Visits -->
    <table style="border-top:none; text-align:left;">
      <tr style="background:#f9f9f9;">
        <td style="width:10%;" class="lbl">Visit No -1</td>
        <td style="width:25%;" class="lbl">${techName}</td>
        <td style="width:15%;" class="lbl">${v1.scheduledDate ? new Date(v1.scheduledDate).toLocaleDateString() : ""}</td>
        <td style="width:15%;" class="lbl">${v1.timeIn ? new Date(v1.timeIn).toLocaleTimeString() : ""}</td>
        <td style="width:35%;" class="lbl">${v1.timeOut ? new Date(v1.timeOut).toLocaleTimeString() : ""}</td>
      </tr>
      <tr style="background:#f9f9f9;">
        <td class="lbl">Visit No -2</td>
        <td class="lbl">${techName}</td>
        <td class="lbl">${v2.scheduledDate ? new Date(v2.scheduledDate).toLocaleDateString() : ""}</td>
        <td class="lbl">${v2.timeIn ? new Date(v2.timeIn).toLocaleTimeString() : ""}</td>
        <td class="lbl">${v2.timeOut ? new Date(v2.timeOut).toLocaleTimeString() : ""}</td>
      </tr>
    </table>

    <!-- Parts -->
    <table style="border-top:none;">
      <thead>
        <tr style="text-align:left; font-size:9px; background:#f9f9f9;">
          <th style="font-weight:normal; width:12%;" class="lbl">Part Code</th>
          <th style="font-weight:normal; width:28%;" class="lbl">Part Description</th>
          <th style="font-weight:normal; width:40%;" class="lbl">Def. Rec. Y/N / Defective Item Code and Serial No.</th>
          <th style="font-weight:normal; width:5%; text-align:center;" class="lbl">Qty</th>
          <th style="font-weight:normal; width:5%; text-align:right;" class="lbl">Rate</th>
          <th style="font-weight:normal; width:10%; text-align:right;" class="lbl">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${partsHtml}
      </tbody>
      <tfoot style="font-size:9px;">
        <tr>
          <td colspan="5" style="border-left:none; text-align:right;" class="lbl">Labour(Service) / Transportation charges (if any) :</td>
          <td style="text-align:right;">${booking.invoiceData?.serviceTotal || 0}</td>
        </tr>
        ${gstFootRows}
        <tr>
          <td colspan="5" style="border-left:none; text-align:right; font-weight:bold; font-size:10px;">Total payable (GST included):</td>
          <td style="text-align:right;">${booking.invoiceData?.totalAmount || 0}</td>
        </tr>
        <tr>
          <td colspan="6" style="border-left:none; text-align:right; font-size:8px; color:#555;" class="lbl">
            Price inclusive of GST. The displayed total is the final amount payable.
          </td>
        </tr>
      </tfoot>
    </table>

    <!-- Compressors -->
    <table style="border-top:none; font-size:9.5px;">
      <tr>
        <td style="width:50%; border-right:none; padding-bottom:12px;">
          <span class="lbl">Defective Compressor Item code:</span><br><br>
          <span class="lbl">Defective Compressor Serial Number:</span><br><br>
          <span class="lbl">Oil Charging Number:</span>
        </td>
        <td style="width:50%; border-left:none; padding-bottom:12px;">
          <span class="lbl">Replaced Compressor Item code:</span><br><br>
          <span class="lbl">Replaced Compressor Serial Number:</span><br>
        </td>
      </tr>
    </table>

    <!-- Reference -->
    <table style="border-top:none; font-size:9.5px;">
      <tr>
        <td style="padding:4px 5px;">
          <span class="lbl">Previous Call reference Case Number:</span> ${requestNo}, <span class="lbl">Created Date:</span> ${createdDate}, <span class="lbl">Action Code:</span> N/A
        </td>
      </tr>
    </table>

    <!-- Satisfaction -->
    <table style="border-top:none;">
      <tr>
        <td style="padding:8px 8px 12px 8px;">
          <div style="font-weight:bold; font-size:10px; margin-bottom: 4px;">I am Satisfied with the job done / repairs carried out on my products and same is working satisfactorily.</div>
          <div class="lbl">Customer Remarks :</div>
          <div style="margin-top:14px; font-weight:bold; font-size:10.5px;">On a scale of 0 to 10, how willing are you to recommend FIXXER SERVICES to your family and friends?</div>
          
          <div class="flex-row" style="margin-top:20px; font-size:10px;">
            <div>Customer Name : __________________________</div>
            <div>Customer Sign : __________________________</div>
            <div>Customer Happy Code : _________________</div>
          </div>
        </td>
      </tr>
    </table>

    <!-- Tear Line -->
    <div style="text-align:center; margin: 8px 0; font-size:9px; color:#666; display:flex; align-items:center; justify-content:center;">
      <span style="flex-grow:1; border-top:1px dashed #999;"></span>
      <span style="padding:0 12px; letter-spacing: 0.5px;">TEAR HERE (CUSTOMER COPY)</span>
      <span style="flex-grow:1; border-top:1px dashed #999;"></span>
    </div>

    <!-- Customer Copy -->
    <table style="font-size:9.5px;">
      <tr>
        <td style="padding:8px;">
          <div class="flex-row" style="margin-bottom:14px;">
            <div><span class="lbl">Customer Name :</span> <strong style="font-size:10px;">${customerName}</strong></div>
            <div><span class="lbl">Service Request No:</span> <strong style="font-size:11px;">${requestNo}</strong></div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="lbl">Job is done :</span> Yes / No
              <div class="logo-text" style="font-size:14px; margin-left:6px;">Fixx<span>er</span></div>
            </div>
          </div>
          <div class="flex-row">
            <div><span class="lbl">Tech Name & Sign :</span> <strong style="font-size:11px;">${techName}</strong> ___________</div>
            <div><span class="lbl">Date :</span> __________________</div>
            <div><span class="lbl">Amount Collected (incl. GST) :</span> <strong>${invoiceAmount}</strong></div>
          </div>
          ${
            gst && gst.taxAmount > 0
              ? `<div style="margin-top:8px; font-size:8.5px; color:#444;">
            ${sacCode ? `SAC ${sacCode} · ` : ""}Taxable ₹${gst.taxableValue.toLocaleString("en-IN")} ·
            ${
              gst.supplyType === "INTER"
                ? `IGST${gst.taxPercent == null ? "" : ` ${gst.taxPercent}%`} ₹${gst.igstAmount.toLocaleString("en-IN")}`
                : gst.supplyType === "INTRA"
                  ? `CGST ₹${gst.cgstAmount.toLocaleString("en-IN")} + SGST ₹${gst.sgstAmount.toLocaleString("en-IN")}`
                  : `GST included ₹${gst.taxAmount.toLocaleString("en-IN")} · supply type pending`
            }
          </div>`
              : ""
          }
        </td>
      </tr>
    </table>

    <!-- Footer -->
    <table style="border:none; margin-top:4px; font-size:8.5px;">
      <tr>
        <td style="border:none; padding:0; line-height: 1.4;">
          <strong>Authorised Service Provider : Cool Air Refrigeration</strong><br>
          <span style="color:#555;">Contact Number :</span> +91 70047 71388<br>
          <span style="color:#555;">Address :</span> MLA Colony, Raja Bazar, Patna 800014, Bihar | <span style="color:#555;">Email :</span> grow@busigrow.in | <span style="color:#555;">GSTIN :</span> 10AHKPR1007K2ZM<br>
          <div style="margin-top:2px; font-style: italic; color:#777;">Note: This is a record rendered and is for usage by Authorised service provider only.</div>
        </td>
      </tr>
    </table>

  </div>
</body>
</html>`;

  const printWindow = window.open("", "_blank", "width=900,height=800");
  if (!printWindow) {
    alert("Please allow popups for this site to print job sheets.");
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
}

import { openOrderInvoice as printOrderInvoice } from "./order-invoice";

export { openOrderInvoice } from "./order-invoice";

export function openPartBill(order: any) {
  printOrderInvoice(order);
}

export function openRetailInvoice(booking: any) {
  const invoiceNo = booking._id?.slice(-8).toUpperCase() || "N/A";
  const date = booking.invoiceData?.generatedAt 
    ? new Date(booking.invoiceData.generatedAt).toLocaleDateString("en-IN") 
    : new Date().toLocaleDateString("en-IN");
  
  const customerName = booking.userId?.fullName || booking.userId?.name || booking.addressData?.name || "Valued Customer";
  const address = booking.addressData?.text || booking.addressData?.zip || "—";
  const phone = booking.contactPhone || booking.userId?.phone || "—";
  
  const brand = booking.productDetails?.brand || "—";
  const modelNo = booking.productDetails?.modelNumber || "—";
  const serialNo = booking.productDetails?.serialNumber || "—";
  
  const additionalCharges = booking.invoiceData?.additionalCharges || [];
  const visits = booking.visits || [];
  const allParts = visits.flatMap((v: any) => v.partsUsed || []);
  const gst = readServiceInvoiceGst(booking.invoiceData);
  const sacCode = gst?.sacCode;
  const gstRows = serviceGstBillTotalsHtml(booking.invoiceData);
  const snapshotItemsHtml = (booking.invoiceData?.lineItems || []).map((line: any) => `
    <tr>
      <td style="padding:12px; border:1px solid #eee;"><strong>${line.description || 'Repair charge'}</strong>${line.warrantyCovered ? ' <span style="font-size:10px;color:#16a34a;font-weight:700;">WARRANTY REPLACEMENT</span>' : ''}${line.classificationCode ? `<br><span style="font-size:11px;color:#666;">${line.classificationType || 'HSN/SAC'} ${line.classificationCode}</span>` : ''}</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">${line.quantity ?? 1}</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${line.unitPrice ?? 0}</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${line.grossAmount ?? line.amount ?? 0}</td>
    </tr>`).join('');

  const itemsHtml = [
    // Service Fee
    `<tr>
      <td style="padding:12px; border:1px solid #eee;">
        <strong>${booking.serviceId?.name || 'Service'} Fee</strong><br>
        <span style="font-size:11px; color:#666;">${booking.serviceType || 'Repair'} Service for ${brand} ${modelNo}</span>
      </td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">1</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${booking.invoiceData?.serviceTotal || 0}</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${booking.invoiceData?.serviceTotal || 0}</td>
    </tr>`,
    ...(booking.invoiceData?.spareParts || []).map((p: any) => {
      const qty = Number(p.quantity) || 1;
      const rate = p.warrantyCovered ? 0 : Number(p.cost) || 0;
      const line = rate * qty;
      return `
    <tr>
      <td style="padding:12px; border:1px solid #eee;">
        <strong>${p.partName}</strong>${p.warrantyCovered ? ' <span style="font-size:10px; color:#16a34a; font-weight:700;">WARRANTY REPLACEMENT</span>' : ''}${Number(p.warrantyMonths) > 0 ? ` <span style="font-size:10px; color:#C8102E; font-weight:700;">${Number(p.warrantyMonths)}-MONTH WARRANTY</span>` : ''}<br>
        <span style="font-size:11px; color:#666;">${p.isThirdParty ? 'Third Party' : 'Inventory'} Component${p.serialNumber ? ` | S/N ${p.serialNumber}` : ''}</span>
      </td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">${qty}</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${rate}</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${line}</td>
    </tr>`;
    }),
    ...(booking.invoiceData?.additionalCharges || []).map((c: any) => `
    <tr>
      <td style="padding:12px; border:1px solid #eee;">
        <strong>${c.label}</strong>
      </td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">1</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${c.amount}</td>
      <td style="padding:12px; border:1px solid #eee; text-align:right;">₹${c.amount}</td>
    </tr>
    `)
  ].filter(Boolean).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; }
  body { width: 210mm; min-height: 297mm; margin: 0 auto; padding: 12mm; color: #1a1a1a; font-family: Arial, sans-serif; line-height: 1.35; font-size: 10px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin-bottom: 16px; border-bottom: 2px solid #e4e4e7; padding-bottom: 12px; }
  .seller-details { margin-top: 5px; color: #52525b; font-size: 9px; line-height: 1.45; }
  .seller-details strong { color: #1a1a1a; }
  .logo { font-size: 27px; font-weight: 800; letter-spacing: -1px; }
  .logo span { color: #e0133a; }
  .invoice-label { max-width: 58%; text-align: right; }
  .invoice-label h1 { font-size: 21px !important; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 16px; }
  .grid > div { min-width: 0; }
  .section-title { margin-bottom: 6px; color: #71717a; font-size: 9px; font-weight: 800; letter-spacing: .8px; text-transform: uppercase; }
  .grid p { margin: 3px 0; }
  table { width: 100%; margin-bottom: 12px; border-collapse: collapse; }
  th { padding: 7px 8px; border: 1px solid #e4e4e7; background: #f4f4f5; font-weight: 700; text-align: left; }
  td { padding: 7px 8px !important; border: 1px solid #e4e4e7 !important; }
  .totals { width: min(100%, 340px); margin-left: auto; border-top: 2px solid #1a1a1a; padding-top: 8px; }
  .total-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; column-gap: 16px; margin-bottom: 5px; font-size: 11px; }
  .total-row > span:first-child { min-width: 0; }
  .total-row > span:last-child { min-width: 72px; text-align: right; white-space: nowrap; }
  .grand-total { margin-top: 7px; border-top: 1px solid #e4e4e7; padding-top: 8px; color: #e0133a; font-size: 15px; font-weight: 800; }
  .service-guarantee { position: relative; overflow: hidden; margin-top: 16px; padding: 12px 14px; border: 1px solid #e4e4e7; border-radius: 8px; background: #fdfdfd; }
  .guarantee-content { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(150px, 1fr); gap: 20px; align-items: start; }
  .quality-assurance { position: relative; display: flex; min-height: 150px; flex-direction: column; align-items: flex-end; justify-content: center; text-align: right; }
  .quality-stamp { position: absolute; top: 50%; right: 0; width: 150px; height: 150px; transform: translateY(-50%); opacity: .05; pointer-events: none; }
  .quality-assurance > *:not(.quality-stamp) { position: relative; z-index: 1; }
  .quality-signature { height: 50px; margin: 5px 0; }
  .footer { margin-top: 14px; padding-top: 8px; border-top: 1px solid #e4e4e7; color: #71717a; font-size: 9px; text-align: center; }
  .footer p { margin: 3px 0; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 6px; background: #f4f4f5; font-weight: 700; font-size: 10px; text-transform: uppercase; }
  @media screen and (max-width: 760px) {
    body { width: 100%; min-height: 0; padding: 20px; }
    .header { gap: 12px; }
    .invoice-label h1 { font-size: 18px !important; }
    .grid { gap: 16px; }
  }
  @media print {
    @page { size: A4 portrait; margin: 10mm; }
    body { width: auto; min-height: 0; margin: 0; padding: 0; font-size: 9px; }
    .no-print { display: none !important; }
    .header, .grid, .totals, .service-guarantee, .footer { break-inside: avoid; page-break-inside: avoid; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    .service-guarantee { padding: 8px 10px; }
  }
</style>
</head>
<body>
  <div class="no-print" style="position: fixed; top: 20px; right: 20px; z-index: 100;">
    <button onclick="window.print()" style="padding: 12px 24px; background: #1a1a1a; color: #fff; border: none; border-radius: 12px; font-weight: 700; cursor: pointer; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);">Print / Save PDF</button>
  </div>

  <div class="header">
    <div>
      <div class="logo">Fixx<span>er</span></div>
      <div class="seller-details">
        <strong>Authorised Service Centre · Cool Air Refrigeration</strong><br>
        MLA Colony, Raja Bazar, Patna 800014, Bihar<br>
        GSTIN: <strong>10AHKPR1007K2ZM</strong> · +91 70047 71388
      </div>
    </div>
    <div class="invoice-label">
      <h1 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -1px;">Tax Invoice / Service Bill</h1>
      <p style="margin: 4px 0 0 0; font-weight: 700; font-size: 16px;">#${invoiceNo}</p>
      <p style="margin: 2px 0 0 0; font-weight: 500; color: #71717a;">Date: ${date}</p>
      <p style="margin: 6px 0 0 0; font-size: 12px; color: #71717a;">Price inclusive of GST · ${sacCode ? `SAC ${sacCode} · ` : "Classification pending · "}${gst?.taxConfigurationComplete === false ? "GST configuration pending" : gst?.taxPercent == null ? "GST breakdown shown per line" : `GST ${gst.taxPercent}%`} · ${gst?.supplyType === "INTER" ? "Inter-state (IGST)" : gst?.supplyType === "INTRA" ? "Intra-state (CGST+SGST)" : "Supply type pending configuration"}</p>
    </div>
  </div>

  <div class="grid">
    <div>
      <div class="section-title">Service Details</div>
      <p style="font-weight: 700; font-size: 15px; margin-bottom: 4px;">${booking.serviceId?.name} - ${booking.serviceType || 'Repair'}</p>
      <p style="color: #71717a;">Brand: <strong>${booking.productDetails?.brand || 'N/A'}</strong></p>
      <p style="color: #71717a;">Model: <strong>${booking.productDetails?.modelNumber || 'N/A'}</strong></p>
      <p style="color: #71717a;">Serial: <strong>${booking.productDetails?.serialNumber || 'N/A'}</strong></p>
      <p style="color: #71717a;">${sacCode ? `SAC: <strong>${sacCode}</strong>` : "Service classification pending configuration"}</p>
    </div>
    <div>
      <div class="section-title">Billed To</div>
      <p style="font-weight: 700; font-size: 15px; margin-bottom: 4px;">${customerName}</p>
      <p style="color: #71717a; max-width: 250px;">${address}</p>
      <p style="margin-top: 8px; font-weight: 600;">Phone: ${phone}</p>
    </div>
  </div>

  <div class="section-title">Bill Items</div>
  <table>
    <thead>
      <tr>
        <th>Description of Service / Part</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Rate</th>
        <th style="text-align:right;">Amount (INR)</th>
      </tr>
    </thead>
    <tbody>
        ${booking.invoiceData?.lineItems?.length ? snapshotItemsHtml : itemsHtml}
    </tbody>
  </table>

  <div class="totals">
    ${gstRows}
    <div class="total-row grand-total">
      <span>Final amount payable (GST included)</span>
      <span>₹${booking.invoiceData?.totalAmount || 0}</span>
    </div>
    <p style="margin: 10px 0 0 0; font-size: 11px; color: #71717a;">Price inclusive of GST. The displayed total is the final amount payable.</p>
  </div>

  <div class="service-guarantee">
    <div class="guarantee-content" style="position: relative; z-index: 1;">
      <div class="guarantee-copy">
        <div class="section-title">Service Guarantee</div>
        <div style="display: flex; align-items: center; gap: 8px; margin-top: 5px;">
           <span style="font-size: 18px; color: #10b981;">✓</span>
           <div>
             <p style="margin: 0; font-weight: 800; font-size: 15px; color: #1a1a1a;">
               ${booking.jobDetails?.warrantyPeriod || '60 Days'} Master Warranty
             </p>
             <p style="margin: 3px 0 0 0; color: #71717a; font-size: 9px; line-height: 1.35;">
               Covers labour for the same fault for ${booking.jobDetails?.warrantyPeriod || '60 Days'} from job completion.
               ${(booking.invoiceData?.spareParts || [])
                 .map((p: any) => {
                   if (p.warrantyCovered) return `${p.partName}: warranty replacement, no charge`;
                   if (Number(p.warrantyMonths) > 0) return `${p.partName}: ${Number(p.warrantyMonths)}-month part warranty`;
                   return '';
                 })
                 .filter(Boolean)
                 .join('. ')}
               Exclusions apply (misuse, third-party parts, unrelated faults, consumables unless listed).
               Full policy: ${typeof window !== 'undefined' ? window.location.origin : ''}/warranty — keep this invoice for claims.
             </p>
           </div>
        </div>
      </div>
      <div class="quality-assurance">
        <svg class="quality-stamp" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45" fill="none" stroke="#e0133a" stroke-width="2" />
          <text x="50" y="50" text-anchor="middle" dominant-baseline="middle" font-size="10" fill="#e0133a" font-weight="bold">FIXXER VERIFIED</text>
        </svg>
        <div class="section-title">Quality Assurance</div>
        <div class="quality-signature">
          <svg width="140" height="50" viewBox="0 0 140 50" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M10 35C30 30 50 15 70 20C90 25 110 40 130 30" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M15 42C40 38 65 25 90 30" stroke="#e0133a" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="3 3" />
            <circle cx="10" cy="35" r="2" fill="#1a1a1a" />
            <circle cx="130" cy="30" r="2" fill="#1a1a1a" />
          </svg>
        </div>
        <div style="font-weight: 900; font-size: 13px; color: #1a1a1a; text-transform: uppercase; letter-spacing: 0.5px;">Master Technician</div>
        <div style="font-size: 10px; color: #e0133a; font-weight: 700; text-transform: uppercase;">Digital Signature Verified</div>
      </div>
    </div>
  </div>

  <div class="footer">
    <p>Authorised Service Centre for Fixxer · Computer-generated tax invoice; no physical signature required.</p>
    <p>Contact: +91 70047 71388 | grow@busigrow.in | www.fixxer.in</p>
  </div>
</body>
</html>`;


  const printWindow = window.open("", "_blank", "width=900,height=850");
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    return;
  }

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const frame = document.createElement("iframe");
  frame.style.position = "fixed";
  frame.style.right = "0";
  frame.style.bottom = "0";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  frame.src = url;
  document.body.appendChild(frame);
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      frame.remove();
    }, 1000);
  };
}
