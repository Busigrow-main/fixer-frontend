"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, FileText, LoaderCircle, PackageCheck, Truck } from "lucide-react";
import ShopNavbar from "@/app/components/shop/ShopNavbar";
import OrderCancelDialog from "@/app/components/shop/orders/OrderCancelDialog";
import { useAuth } from "@/app/context/AuthContext";
import { API_URL } from "@/app/config";
import { openOrderInvoice } from "@/app/admin/utils/order-invoice";
import { applianceProductHref } from "@/app/lib/shop-copy";

type Order = {
  _id: string;
  orderType?: string;
  status: string;
  cancelledBy?: "ADMIN" | "CUSTOMER" | string | null;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  paymentStatus?: string;
  paymentMethod?: string;
  createdAt?: string;
  updatedAt?: string;
  contactData?: { name?: string; phone?: string; email?: string; address?: string; notes?: string };
  items?: { quantity?: number; priceAtPurchase?: number | string; partId?: { name?: string; sku?: string; imageUrls?: string[]; warrantyMonths?: number } }[];
  applianceItem?: { name?: string; brand?: string; modelNumber?: string; quantity?: number; price?: number; slug?: string; applianceCategory?: string };
  invoiceData?: {
    totalAmount?: number;
    taxConfigurationComplete?: boolean;
    lineItems?: {
      description: string;
      quantity: number;
      unitPrice: number;
      amount: number;
      grossAmount?: number;
      taxableAmount?: number;
      taxPercent?: number;
      taxAmount?: number;
      cgstAmount?: number;
      sgstAmount?: number;
      igstAmount?: number;
      supplyType?: "INTRA" | "INTER";
      hsn?: string;
      classificationType?: string;
    }[];
  };
  courierTracking?: { courierName?: string; trackingNumber?: string };
  canCancel?: boolean;
  invoiceAvailable?: boolean;
};
type Tracking = { status?: string; paymentStatus?: string; paymentMethod?: string | null; courierTracking?: { courierName?: string; trackingNumber?: string } | null; cancelledBy?: "ADMIN" | "CUSTOMER" | string | null; cancellationReason?: string | null; cancelledAt?: string | null; createdAt?: string; updatedAt?: string; canCancel?: boolean; invoiceAvailable?: boolean };
const money = (value: number) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const date = (value?: string) => value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";

export default function OrderDetailsClient({ id }: { id: string }) {
  const router = useRouter();
  const { token, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => { setPlaced(new URLSearchParams(window.location.search).get("placed") === "1"); }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!token) { router.replace(`/login?redirect=${encodeURIComponent(`/orders/${id}`)}`); return; }

    let controller = new AbortController();
    const load = (showSpinner: boolean) => {
      controller.abort();
      controller = new AbortController();
      if (showSpinner) setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      Promise.all([
        fetch(`${API_URL}/user/part-orders/${encodeURIComponent(id)}`, { headers, cache: "no-store", signal: controller.signal }),
        fetch(`${API_URL}/user/part-orders/${encodeURIComponent(id)}/tracking`, { headers, cache: "no-store", signal: controller.signal }),
      ]).then(async ([orderResponse, trackingResponse]) => {
        const body = await orderResponse.json().catch(() => ({}));
        if (orderResponse.status === 401) { router.replace(`/login?redirect=${encodeURIComponent(`/orders/${id}`)}`); return; }
        if (!orderResponse.ok) throw new Error(body.message || "Could not load this order.");
        setOrder(body);
        if (trackingResponse.ok) setTracking(await trackingResponse.json());
        setError("");
      }).catch((cause) => {
        if (controller.signal.aborted) return;
        if (showSpinner) setError(cause instanceof Error ? cause.message : "Could not load this order.");
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    };

    load(true);
    const onVisible = () => {
      if (document.visibilityState === "visible") load(false);
    };
    const refreshTimer = window.setInterval(onVisible, 30_000);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [authLoading, token, id, router]);

  const status = String(tracking?.status || order?.status || "PENDING").toUpperCase();
  const appliance = order?.orderType === "appliance";
  const stages = ["PENDING", "PROCESSING", "DISPATCHED", "DELIVERED"];
  const stage = stages.indexOf(status);
  const statusLabel =
    status === "DISPATCHED" ? "SENT TO CUSTOMER" :
    status === "PENDING" ? "ORDER PLACED" :
    status.replaceAll("_", " ");
  const stageLabels = ["Order placed", "Processing", "Sent to you", "Delivered"];
  const items = order?.items || [];
  const title = appliance ? order?.applianceItem?.name || "Appliance order" : items[0]?.partId?.name || "Spare part order";
  const total = Number(order?.invoiceData?.totalAmount || (appliance ? (order?.applianceItem?.price || 0) * (order?.applianceItem?.quantity || 1) : 0));
  const canCancel = Boolean(order?.canCancel ?? tracking?.canCancel ?? (status === "PENDING" || status === "PROCESSING"));
  const invoiceAvailable = Boolean(order?.invoiceAvailable ?? tracking?.invoiceAvailable ?? status === "DELIVERED");

  const submitCancel = async () => {
    if (!token || !order || cancelling) return;
    const reason = cancelReason.trim();
    if (!reason) return;
    setCancelling(true);
    setActionError("");
    try {
      const response = await fetch(`${API_URL}/user/part-orders/${encodeURIComponent(order._id)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Could not cancel this order.");
      setOrder(body);
      setTracking((current) => current ? { ...current, status: body.status, canCancel: false, invoiceAvailable: false } : current);
      setCancelOpen(false);
      setCancelReason("");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not cancel this order.");
    } finally {
      setCancelling(false);
    }
  };

  return <div className="shop-shell -mt-14 min-h-screen bg-[#f6f6f6] md:mt-0"><ShopNavbar mobileTitle="Order" mobileBackHref="/orders" /><main className="mx-auto w-full max-w-3xl px-3 pb-28 pt-2 sm:px-5 md:pt-8">
    <Link href="/orders" className="hidden items-center gap-2 text-sm font-medium text-zinc-600 hover:text-primary md:inline-flex"><ArrowLeft className="h-4 w-4" /> All orders</Link>
    {loading ? <div role="status" className="mt-5 flex min-h-64 items-center justify-center gap-2 rounded-2xl bg-white text-sm text-zinc-600"><LoaderCircle className="h-5 w-5 animate-spin text-primary" /> Loading order…</div> : error || !order ? <div role="alert" className="mt-5 rounded-2xl border border-zinc-200 bg-white p-8 text-center"><h1 className="text-base font-medium text-zinc-900">Order unavailable</h1><p className="mt-2 text-sm text-zinc-600">{error || "This order could not be found."}</p><Link href="/orders" className="mt-4 inline-flex font-medium text-primary">Return to orders</Link></div> : <>
      <header className="mb-4 mt-1 hidden md:block"><p className="text-xs font-medium uppercase tracking-[.14em] text-zinc-500">Order #{order._id.slice(-8).toUpperCase()}</p><h1 className="mt-1 text-2xl font-semibold text-zinc-950">{title}</h1><p className="mt-1 text-sm text-zinc-500">Placed {date(order.createdAt)}</p></header>
      {placed && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Order placed successfully. We’ll update its status here.</p>}

      <section id="tracking" className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="text-[15px] font-medium text-zinc-900">Order status</h2><p className="mt-1 text-xs text-zinc-500">Status last updated {date(tracking?.updatedAt || order.updatedAt)}</p><p className="mt-1 text-xs text-zinc-600">Payment: {String(tracking?.paymentStatus || order.paymentStatus || "UNPAID").replaceAll("_", " ")}</p></div><span className={`rounded-full px-3 py-1 text-xs font-medium ${status === "CANCELLED" || status === "RETURNED" ? "bg-red-50 text-red-700" : status === "DELIVERED" ? "bg-emerald-50 text-emerald-700" : status === "DISPATCHED" ? "bg-emerald-50 text-emerald-800" : "bg-blue-50 text-blue-700"}`}>{statusLabel}</span></div>
        {stage >= 0 ? <ol className="mt-6 grid grid-cols-4 gap-1" aria-label="Order progress">{stageLabels.map((label, index) => <li key={label} className="relative text-center"><div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full ${index <= stage ? "bg-emerald-600 text-white" : "bg-zinc-100 text-zinc-400"}`}>{index <= stage ? <Check className="h-4 w-4" /> : <span className="text-[10px]">{index + 1}</span>}</div><p className={`mt-2 text-[10px] sm:text-xs ${index <= stage ? "text-zinc-600" : "text-zinc-400"}`}>{label}</p></li>)}</ol> : <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-900"><p>{status === "CANCELLED" && (tracking?.cancelledBy || order.cancelledBy) === "ADMIN" ? "This order was cancelled by Fixxer." : status === "CANCELLED" && (tracking?.cancelledBy || order.cancelledBy) === "CUSTOMER" ? "You cancelled this order." : `This order is ${statusLabel.toLowerCase()}.`}</p>{status === "CANCELLED" && (tracking?.cancellationReason || order.cancellationReason) && <p className="mt-1 leading-relaxed"><span className="font-semibold">Reason:</span> {tracking?.cancellationReason || order.cancellationReason}</p>}</div>}
        {(tracking?.courierTracking?.trackingNumber || order.courierTracking?.trackingNumber) && <div className="mt-4 flex items-start gap-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900"><Truck className="mt-0.5 h-4 w-4 shrink-0" /><p><span className="font-medium">{tracking?.courierTracking?.courierName || order.courierTracking?.courierName || "Courier"}</span><br />Tracking number: {tracking?.courierTracking?.trackingNumber || order.courierTracking?.trackingNumber}</p></div>}
      </section>

      <section className="mt-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5"><h2 className="text-[15px] font-medium text-zinc-900">Items</h2><div className="mt-3 divide-y divide-zinc-100">{appliance ? (() => {
        const href = order.applianceItem?.slug ? applianceProductHref(order.applianceItem.slug, order.applianceItem.applianceCategory) : null;
        const row = <><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-50 text-zinc-400"><PackageCheck className="h-5 w-5" /></div><div className="min-w-0 flex-1"><p className="text-sm font-medium text-zinc-900">{order.applianceItem?.name}</p><p className="text-xs text-zinc-500">Qty {order.applianceItem?.quantity || 1}</p></div><span className="text-sm font-medium">{money((order.applianceItem?.price || 0) * (order.applianceItem?.quantity || 1))}</span></>;
        return href ? <Link href={href} className="flex items-center gap-3 py-3 transition hover:bg-zinc-50">{row}</Link> : <div className="flex items-center gap-3 py-3">{row}</div>;
      })() : items.map((item, index) => {
        const href = item.partId?.sku ? `/shop/spare-parts/${encodeURIComponent(item.partId.sku)}` : null;
        const row = <><div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zinc-50 text-zinc-300">{item.partId?.imageUrls?.[0] ? <Image src={item.partId.imageUrls[0]} alt={item.partId.name || "Spare part"} fill unoptimized sizes="48px" className="object-contain p-1" /> : <PackageCheck className="h-5 w-5" />}</div><div className="min-w-0 flex-1"><p className="text-sm font-medium text-zinc-900">{item.partId?.name || "Spare part"}</p><p className="text-xs text-zinc-500">{item.partId?.sku || ""} · Qty {item.quantity || 1}</p></div></>;
        return href ? <Link key={`${item.partId?.sku || "part"}-${index}`} href={href} className="flex items-center gap-3 py-3 transition hover:bg-zinc-50">{row}</Link> : <div key={`${item.partId?.sku || "part"}-${index}`} className="flex items-center gap-3 py-3">{row}</div>;
      })}</div>
        {order.invoiceData?.lineItems?.map((line, index) => <div key={`${line.description}-${index}`} className="py-1.5 text-xs text-zinc-500">
          <div className="flex justify-between gap-3"><span>{line.description} × {line.quantity}</span><span>{money(Number(line.grossAmount ?? line.amount) || 0)}</span></div>
          {line.taxableAmount == null ? <p className="mt-1 text-amber-700">GST details pending verified rate and HSN/SAC configuration.</p> : <p className="mt-1">Taxable {money(line.taxableAmount)}{line.supplyType === "INTER" || Number(line.igstAmount) > 0 ? ` · IGST included ${money(Number(line.igstAmount) || 0)}` : line.supplyType === "INTRA" || Number(line.cgstAmount) > 0 || Number(line.sgstAmount) > 0 ? ` · CGST ${money(Number(line.cgstAmount) || 0)} + SGST ${money(Number(line.sgstAmount) || 0)} included` : Number(line.taxAmount) > 0 ? ` · GST included ${money(Number(line.taxAmount))}; supply type pending` : " · GST included"}</p>}
          {line.hsn && <p className="mt-1">{line.classificationType || "HSN/SAC"} {line.hsn}</p>}
        </div>)}
        {order.invoiceData?.taxConfigurationComplete === false && <p className="mt-1 text-xs text-amber-700">GST details are pending verified catalog settings. Your order total remains the final amount payable.</p>}
        <p className="mt-2 text-xs text-zinc-500">Price inclusive of GST.</p>
        <div className="mt-2 flex justify-between border-t border-zinc-100 pt-3 text-[15px] font-semibold text-zinc-950"><span>Final amount payable</span><span>{total ? money(total) : "To be confirmed"}</span></div>
      </section>

      {order.contactData && <section className="mt-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5"><h2 className="text-[15px] font-medium text-zinc-900">Delivery details</h2><p className="mt-2 text-sm font-medium text-zinc-800">{order.contactData.name}</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-zinc-600">{order.contactData.address}</p><p className="mt-1 text-sm text-zinc-600">{order.contactData.phone}{order.contactData.email ? ` · ${order.contactData.email}` : ""}</p>{order.contactData.notes && <p className="mt-2 text-xs text-zinc-500">{order.contactData.notes}</p>}</section>}
      {actionError && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{actionError}</p>}
      <div className="mt-4 space-y-2">
        {canCancel && (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-rose-200 bg-white px-4 text-sm font-medium text-rose-700"
          >
            Cancel order
          </button>
        )}
        {invoiceAvailable && (
          <button
            type="button"
            onClick={() => openOrderInvoice(order)}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-800"
          >
            <FileText className="h-4 w-4" /> Download invoice
          </button>
        )}
        {!invoiceAvailable && status !== "CANCELLED" && status !== "RETURNED" && (
          <p className="text-[12px] text-zinc-500">The tax invoice is posted here after delivery.</p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/shop"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-800 whitespace-nowrap"
          >
            Continue shopping
          </Link>
          <Link
            href="/orders"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-3 text-sm font-medium text-white whitespace-nowrap"
          >
            All orders
          </Link>
        </div>
      </div>
      <OrderCancelDialog
        open={cancelOpen}
        reason={cancelReason}
        submitting={cancelling}
        onReasonChange={setCancelReason}
        onClose={() => { if (!cancelling) setCancelOpen(false); }}
        onConfirm={() => void submitCancel()}
      />
    </>}
  </main></div>;
}
