"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import { useAuth } from "@/app/context/AuthContext";
import {
  approveAdminPartRequest,
  cancelAdminPartRequest,
  denyAdminPartRequest,
  listAdminPartRequests,
} from "@/app/lib/admin-part-requests-api";
import type { TechnicianPartRequest, TechnicianPartRequestStatus } from "@/app/types/technician";

const PAGE_SIZE = 20;
type Action = "APPROVE" | "DENY" | "CANCEL";

function refId(value: string | { _id: string }): string {
  return typeof value === "string" ? value : value._id;
}

function dateLabel(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function partName(request: TechnicianPartRequest): string {
  return typeof request.sparePartId === "string" ? request.sparePartId : request.sparePartId.name;
}

function technicianLabel(request: TechnicianPartRequest): string {
  return typeof request.technicianId === "string"
    ? request.technicianId
    : request.technicianId.name || request.technicianId.phone || request.technicianId._id;
}

function bookingLabel(request: TechnicianPartRequest): string {
  return typeof request.bookingId === "string" ? request.bookingId : request.bookingId._id;
}

export default function AdminPartRequestsPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState<TechnicianPartRequestStatus | "ALL">("PENDING");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TechnicianPartRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<{ request: TechnicianPartRequest; action: Action } | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await listAdminPartRequests(token, { status, page, limit: PAGE_SIZE });
      setData(response.data);
      setTotal(response.total);
      setTotalPages(Math.max(1, response.totalPages));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load technician part requests.");
    } finally {
      setLoading(false);
    }
  }, [page, status, token]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetches the selected admin queue.
  useEffect(() => { void load(); }, [load]);

  const selectStatus = (value: TechnicianPartRequestStatus | "ALL") => {
    setStatus(value);
    setPage(1);
  };

  const runAction = async () => {
    if (!token || !confirm) return;
    if (confirm.action !== "APPROVE" && !reason.trim()) {
      setError("A reason is required for denial or cancellation.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (confirm.action === "APPROVE") {
        await approveAdminPartRequest(token, confirm.request._id);
        setNotice(`Approved ${partName(confirm.request)} and reserved ${confirm.request.requestedQuantity} unit(s).`);
      } else if (confirm.action === "DENY") {
        await denyAdminPartRequest(token, confirm.request._id, reason.trim());
        setNotice("Part request denied.");
      } else {
        await cancelAdminPartRequest(token, confirm.request._id, reason.trim());
        setNotice("Part request cancelled; unissued reserved stock was released.");
      }
      setConfirm(null);
      setReason("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this part request.");
    } finally {
      setBusy(false);
    }
  };

  const needsReason = confirm?.action === "DENY" || confirm?.action === "CANCEL";
  const actionTitle = confirm?.action === "APPROVE" ? "Approve and reserve stock?" : confirm?.action === "DENY" ? "Deny this request?" : "Cancel this request?";
  const actionDescription = !confirm
    ? "Update this technician part request."
    : confirm.action === "APPROVE"
      ? `Reserve all ${confirm.request.requestedQuantity} requested unit(s) of ${partName(confirm.request)} from saleable shop stock. The reservation is applied atomically.`
      : confirm.action === "DENY"
        ? `Deny the request for ${partName(confirm.request)}. The reason will be stored in the audit history.`
        : `Cancel the remaining request for ${partName(confirm.request)}. Unissued reserved quantity will return to saleable stock; issued quantity must already be consumed or returned.`;

  return <div style={{ display: "flex", flexDirection: "column", gap: 18, padding: "0 8px" }}>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
      <div><h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>Technician Part Requests</h2><p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 5 }}>Review inventory requests. Approval reserves stock from shop sales until the technician issues it or an unused return restores it.</p></div>
      <Link className="admin-btn admin-btn-secondary admin-btn-sm" href="/admin/spare-parts">Spare parts inventory</Link>
    </header>

    {(error || notice) && <div role={error ? "alert" : "status"} className="admin-card" style={{ padding: 12, color: error ? "var(--admin-error)" : "var(--admin-success)" }}>{error || notice}</div>}

    <section className="admin-card" style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <div><h3 style={{ fontSize: 16, fontWeight: 750 }}>Request queue</h3><small style={{ color: "var(--admin-text-dim)" }}>{total} request(s)</small></div>
        <div className="admin-inline-actions">
          <label className="admin-label" htmlFor="part-request-status">Status</label>
          <select id="part-request-status" className="admin-input" value={status} onChange={(event) => selectStatus(event.target.value as TechnicianPartRequestStatus | "ALL")}>
            <option value="PENDING">Pending</option><option value="ALL">All statuses</option>
            {(["APPROVED", "PARTIALLY_ISSUED", "ISSUED", "FULFILLED", "DENIED", "CANCELLED"] as const).map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
          </select>
          <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => void load()} disabled={loading}>Refresh</button>
        </div>
      </div>

      {loading ? <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Loading part requests…</p></div>
        : error && !data.length ? <div className="admin-empty"><p>Could not load the request queue.</p><button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => void load()}>Retry</button></div>
          : data.length === 0 ? <div className="admin-empty"><p>No technician part requests match this status.</p></div>
            : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Requested</th><th>Part</th><th>Technician</th><th>Job / visit</th><th>Quantities</th><th>Status</th><th>Actions</th></tr></thead><tbody>{data.map((request) => {
              const booking = typeof request.bookingId === "string" ? null : request.bookingId;
              const visit = typeof request.visitId === "string" ? null : request.visitId;
              const part = typeof request.sparePartId === "string" ? null : request.sparePartId;
              const outstanding = request.issuedQuantity - request.consumedQuantity - request.unusedReturnedQuantity - request.defectiveReturnedQuantity;
              const canCancel = ["APPROVED", "PARTIALLY_ISSUED", "ISSUED"].includes(request.status) && outstanding === 0;
              return <tr key={request._id}>
                <td>{dateLabel(request.createdAt)}</td>
                <td><strong>{partName(request)}</strong><small style={{ display: "block", color: "var(--admin-text-muted)" }}>{part?.sku || part?.partNumber || ""}{part ? ` · ${Number(part.stock || 0)} available` : ""}</small></td>
                <td>{technicianLabel(request)}<small style={{ display: "block", color: "var(--admin-text-muted)" }}>{refId(request.technicianId).slice(-8)}</small></td>
                <td><Link href={`/admin/bookings/${encodeURIComponent(bookingLabel(request))}`}>{booking?.serviceType || booking?.status || bookingLabel(request).slice(-8)}</Link><small style={{ display: "block", color: "var(--admin-text-muted)" }}>Visit {visit?.visitOrder || refId(request.visitId).slice(-6)}</small></td>
                <td><small>Requested {request.requestedQuantity} · Approved {request.approvedQuantity} · Issued {request.issuedQuantity}</small><small style={{ display: "block", color: "var(--admin-text-muted)" }}>Used {request.consumedQuantity} · Unused {request.unusedReturnedQuantity} · Defective {request.defectiveReturnedQuantity}</small></td>
                <td><span className="admin-badge admin-badge-ghost">{request.status.replaceAll("_", " ")}</span>{part?.quarantinedStock ? <small style={{ display: "block", color: "var(--admin-text-muted)", marginTop: 4 }}>Part quarantine: {part.quarantinedStock}</small> : null}</td>
                <td><div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {request.status === "PENDING" && <><button className="admin-btn admin-btn-primary admin-btn-sm" disabled={busy} onClick={() => setConfirm({ request, action: "APPROVE" })}>Approve</button><button className="admin-btn admin-btn-danger admin-btn-sm" disabled={busy} onClick={() => { setReason(""); setConfirm({ request, action: "DENY" }); }}>Deny</button></>}
                  {canCancel && <button className="admin-btn admin-btn-secondary admin-btn-sm" disabled={busy} onClick={() => { setReason(""); setConfirm({ request, action: "CANCEL" }); }}>Cancel / release</button>}
                  {request.status === "APPROVED" || request.status === "PARTIALLY_ISSUED" || request.status === "ISSUED" ? <small style={{ color: "var(--admin-text-muted)" }}>{outstanding > 0 ? `Resolve ${outstanding} issued unit(s) before cancelling.` : ""}</small> : null}
                </div></td>
              </tr>;
            })}</tbody></table></div>}

      {!loading && totalPages > 1 && <div className="admin-pagination"><span>Page {page} of {totalPages}</span><div className="admin-pagination-btns"><button className="admin-pagination-btn" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button><button className="admin-pagination-btn" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>›</button></div></div>}
    </section>

    <ConfirmActionDialog
      open={Boolean(confirm)}
      title={actionTitle || "Confirm action"}
      description={actionDescription || "Update this technician part request."}
      confirmLabel={confirm?.action === "APPROVE" ? "Approve and reserve" : confirm?.action === "DENY" ? "Deny request" : "Cancel request"}
      busy={busy}
      destructive={confirm?.action !== "APPROVE"}
      confirmDisabled={Boolean(needsReason && !reason.trim())}
      onCancel={() => !busy && setConfirm(null)}
      onConfirm={() => void runAction()}
    >
      {needsReason && <label className="admin-label">Reason required<textarea className="admin-input" rows={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Enter the reason for this decision" style={{ marginTop: 6 }} /></label>}
    </ConfirmActionDialog>
  </div>;
}
