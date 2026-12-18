"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import { useAuth } from "@/app/context/AuthContext";
import {
  approveAdminPartRequest,
  cancelAdminPartRequest,
  consumeAdminPartRequest,
  denyAdminPartRequest,
  handoverAdminPartRequest,
  issueAdminPartRequest,
  listAdminPartQuarantine,
  listAdminPartRequests,
  returnAdminPartRequest,
} from "@/app/lib/admin-part-requests-api";
import type {
  InventoryPart,
  TechnicianPartRequest,
  TechnicianPartRequestStatus,
} from "@/app/types/technician";

const PAGE_SIZE = 20;
type ReviewAction = "APPROVE" | "DENY" | "CANCEL";
type StockAction =
  | "ISSUE"
  | "HANDOVER"
  | "CONSUME"
  | "RETURN_UNUSED"
  | "RETURN_DEFECTIVE";

function refId(value: string | { _id: string }): string {
  return typeof value === "string" ? value : value._id;
}

function dateLabel(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function partName(request: TechnicianPartRequest): string {
  return typeof request.sparePartId === "string"
    ? request.sparePartId
    : request.sparePartId.name;
}

function technicianLabel(request: TechnicianPartRequest): string {
  return typeof request.technicianId === "string"
    ? request.technicianId
    : request.technicianId.name ||
        request.technicianId.phone ||
        request.technicianId._id;
}

function bookingLabel(request: TechnicianPartRequest): string {
  return typeof request.bookingId === "string"
    ? request.bookingId
    : request.bookingId._id;
}

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `admin-part-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function remainingToIssue(request: TechnicianPartRequest) {
  return Math.max(0, request.approvedQuantity - request.issuedQuantity);
}

function outstandingIssued(request: TechnicianPartRequest) {
  return Math.max(
    0,
    request.issuedQuantity -
      request.consumedQuantity -
      request.unusedReturnedQuantity -
      request.defectiveReturnedQuantity,
  );
}

export default function AdminPartRequestsPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState<TechnicianPartRequestStatus | "ALL">(
    "PENDING",
  );
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TechnicianPartRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<{
    request: TechnicianPartRequest;
    action: ReviewAction;
  } | null>(null);
  const [stock, setStock] = useState<{
    request: TechnicianPartRequest;
    action: StockAction;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [pendingKeys, setPendingKeys] = useState<Record<string, string>>({});
  const [quarantine, setQuarantine] = useState<
    Array<InventoryPart & { quarantinedStock?: number }>
  >([]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [response, bucket] = await Promise.all([
        listAdminPartRequests(token, {
          status,
          page,
          limit: PAGE_SIZE,
        }),
        listAdminPartQuarantine(token, { page: 1, limit: 20 }),
      ]);
      setData(response.data);
      setTotal(response.total);
      setTotalPages(Math.max(1, response.totalPages));
      setQuarantine(bucket.data || []);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load technician part requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, status, token]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetches the selected admin queue.
  useEffect(() => {
    void load();
  }, [load]);

  const selectStatus = (value: TechnicianPartRequestStatus | "ALL") => {
    setStatus(value);
    setPage(1);
  };

  const openStock = (request: TechnicianPartRequest, action: StockAction) => {
    const max =
      action === "ISSUE" || action === "HANDOVER"
        ? remainingToIssue(request)
        : outstandingIssued(request);
    setQuantity(String(Math.max(1, max)));
    setReason("");
    setStock({ request, action });
  };

  const runReview = async () => {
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
        setNotice(
          `Approved ${partName(confirm.request)} and reserved ${confirm.request.requestedQuantity} unit(s).`,
        );
      } else if (confirm.action === "DENY") {
        await denyAdminPartRequest(token, confirm.request._id, reason.trim());
        setNotice("Part request denied.");
      } else {
        await cancelAdminPartRequest(token, confirm.request._id, reason.trim());
        setNotice(
          "Part request cancelled; unissued reserved stock was released.",
        );
      }
      setConfirm(null);
      setReason("");
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update this part request.",
      );
    } finally {
      setBusy(false);
    }
  };

  const runStock = async () => {
    if (!token || !stock) return;
    const amount = Number(quantity);
    const max =
      stock.action === "ISSUE" || stock.action === "HANDOVER"
        ? remainingToIssue(stock.request)
        : outstandingIssued(stock.request);
    if (!Number.isInteger(amount) || amount < 1 || amount > max) {
      setError(`Quantity must be a whole number from 1 to ${max}.`);
      return;
    }
    if (stock.action === "RETURN_DEFECTIVE" && !reason.trim()) {
      setError("A reason is required for defective returns.");
      return;
    }

    const key = `${stock.action}:${stock.request._id}:${amount}`;
    const idempotencyKey = pendingKeys[key] || createIdempotencyKey();
    setPendingKeys((current) => ({ ...current, [key]: idempotencyKey }));
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (stock.action === "ISSUE") {
        await issueAdminPartRequest(token, stock.request._id, {
          quantity: amount,
          idempotencyKey,
        });
        setNotice(`Issued ${amount} unit(s) of ${partName(stock.request)}.`);
      } else if (stock.action === "HANDOVER") {
        await handoverAdminPartRequest(token, stock.request._id, {
          quantity: amount,
          idempotencyKey,
          rev: Number((stock.request as { rev?: number }).rev) || 0,
        });
        setNotice(
          `Storekeeper handover issued ${amount} unit(s) of ${partName(stock.request)}.`,
        );
      } else if (stock.action === "CONSUME") {
        await consumeAdminPartRequest(token, stock.request._id, {
          quantity: amount,
          idempotencyKey,
        });
        setNotice(`Recorded ${amount} unit(s) used on the job.`);
      } else {
        await returnAdminPartRequest(token, stock.request._id, {
          quantity: amount,
          idempotencyKey,
          condition:
            stock.action === "RETURN_UNUSED" ? "UNUSED" : "DEFECTIVE",
          ...(stock.action === "RETURN_DEFECTIVE"
            ? { reason: reason.trim() }
            : {}),
        });
        setNotice(
          stock.action === "RETURN_UNUSED"
            ? `Returned ${amount} unused unit(s) to stock.`
            : `Moved ${amount} defective unit(s) to quarantine.`,
        );
      }
      setPendingKeys((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setStock(null);
      setReason("");
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update stock for this request. Retry reuses the same key.",
      );
    } finally {
      setBusy(false);
    }
  };

  const needsReason =
    confirm?.action === "DENY" ||
    confirm?.action === "CANCEL" ||
    stock?.action === "RETURN_DEFECTIVE";
  const actionTitle = confirm
    ? confirm.action === "APPROVE"
      ? "Approve and reserve stock?"
      : confirm.action === "DENY"
        ? "Deny this request?"
        : "Cancel this request?"
    : stock
      ? stock.action === "ISSUE"
        ? "Issue reserved stock?"
        : stock.action === "HANDOVER"
          ? "Storekeeper handover?"
          : stock.action === "CONSUME"
            ? "Record parts used?"
            : stock.action === "RETURN_UNUSED"
              ? "Return unused parts?"
              : "Quarantine defective parts?"
      : "Confirm action";
  const actionDescription = confirm
    ? confirm.action === "APPROVE"
      ? `Reserve all ${confirm.request.requestedQuantity} requested unit(s) of ${partName(confirm.request)} from saleable shop stock. The reservation is applied atomically.`
      : confirm.action === "DENY"
        ? `Deny the request for ${partName(confirm.request)}. The reason will be stored in the audit history.`
        : `Cancel the remaining request for ${partName(confirm.request)}. Unissued reserved quantity will return to saleable stock; issued quantity must already be consumed or returned.`
    : stock
      ? stock.action === "ISSUE"
        ? `Issue up to ${remainingToIssue(stock.request)} approved unit(s) of ${partName(stock.request)} to the staff technician.`
        : stock.action === "HANDOVER"
          ? `Confirm storekeeper custody and issue up to ${remainingToIssue(stock.request)} unit(s) of ${partName(stock.request)}. Records handoverConfirmedBy and bumps rev.`
          : stock.action === "CONSUME"
            ? `Mark issued units of ${partName(stock.request)} as installed on the job (${outstandingIssued(stock.request)} still outstanding).`
            : stock.action === "RETURN_UNUSED"
              ? `Return unused issued units of ${partName(stock.request)} to saleable stock.`
              : `Move defective issued units of ${partName(stock.request)} to quarantine (not saleable).`
      : "Update this technician part request.";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, padding: "0 8px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>
            Technician Part Requests
          </h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 5 }}>
            Approve reserves stock. For staff jobs, issue / use / return here —
            the admin panel stands in for the technician app.
          </p>
        </div>
        <Link
          className="admin-btn admin-btn-secondary admin-btn-sm"
          href="/admin/spare-parts"
        >
          Spare parts inventory
        </Link>
      </header>

      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className="admin-card"
          style={{
            padding: 12,
            color: error ? "var(--admin-error)" : "var(--admin-success)",
          }}
        >
          {error || notice}
        </div>
      )}

      <section className="admin-card" style={{ padding: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 750 }}>Request queue</h3>
            <small style={{ color: "var(--admin-text-dim)" }}>
              {total} request(s)
            </small>
          </div>
          <div className="admin-inline-actions">
            <label className="admin-label" htmlFor="part-request-status">
              Status
            </label>
            <select
              id="part-request-status"
              className="admin-input"
              value={status}
              onChange={(event) =>
                selectStatus(
                  event.target.value as TechnicianPartRequestStatus | "ALL",
                )
              }
            >
              <option value="PENDING">Pending</option>
              <option value="ALL">All statuses</option>
              {(
                [
                  "APPROVED",
                  "PARTIALLY_ISSUED",
                  "ISSUED",
                  "FULFILLED",
                  "DENIED",
                  "CANCELLED",
                ] as const
              ).map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            <button
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={() => void load()}
              disabled={loading}
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="admin-empty">
            <div className="admin-spinner" style={{ margin: "0 auto" }} />
            <p>Loading part requests…</p>
          </div>
        ) : error && !data.length ? (
          <div className="admin-empty">
            <p>Could not load the request queue.</p>
            <button
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={() => void load()}
            >
              Retry
            </button>
          </div>
        ) : data.length === 0 ? (
          <div className="admin-empty">
            <p>No technician part requests match this status.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Requested</th>
                  <th>Part</th>
                  <th>Technician</th>
                  <th>Job / visit</th>
                  <th>Quantities</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((request) => {
                  const booking =
                    typeof request.bookingId === "string"
                      ? null
                      : request.bookingId;
                  const visit =
                    typeof request.visitId === "string" ? null : request.visitId;
                  const part =
                    typeof request.sparePartId === "string"
                      ? null
                      : request.sparePartId;
                  const toIssue = remainingToIssue(request);
                  const outstanding = outstandingIssued(request);
                  const canCancel =
                    ["APPROVED", "PARTIALLY_ISSUED", "ISSUED"].includes(
                      request.status,
                    ) && outstanding === 0;
                  return (
                    <tr key={request._id}>
                      <td>{dateLabel(request.createdAt)}</td>
                      <td>
                        <strong>{partName(request)}</strong>
                        <small
                          style={{
                            display: "block",
                            color: "var(--admin-text-muted)",
                          }}
                        >
                          {part?.sku || part?.partNumber || ""}
                          {part ? ` · ${Number(part.stock || 0)} available` : ""}
                        </small>
                      </td>
                      <td>
                        {technicianLabel(request)}
                        <small
                          style={{
                            display: "block",
                            color: "var(--admin-text-muted)",
                          }}
                        >
                          {refId(request.technicianId).slice(-8)}
                        </small>
                      </td>
                      <td>
                        <Link
                          href={`/admin/bookings/${encodeURIComponent(bookingLabel(request))}`}
                        >
                          {booking?.serviceType ||
                            booking?.status ||
                            bookingLabel(request).slice(-8)}
                        </Link>
                        <small
                          style={{
                            display: "block",
                            color: "var(--admin-text-muted)",
                          }}
                        >
                          Visit {visit?.visitOrder || refId(request.visitId).slice(-6)}
                        </small>
                      </td>
                      <td>
                        <small>
                          Requested {request.requestedQuantity} · Approved{" "}
                          {request.approvedQuantity} · Issued{" "}
                          {request.issuedQuantity}
                        </small>
                        <small
                          style={{
                            display: "block",
                            color: "var(--admin-text-muted)",
                          }}
                        >
                          Used {request.consumedQuantity} · Unused{" "}
                          {request.unusedReturnedQuantity} · Defective{" "}
                          {request.defectiveReturnedQuantity}
                        </small>
                      </td>
                      <td>
                        <span className="admin-badge admin-badge-ghost">
                          {request.status.replaceAll("_", " ")}
                        </span>
                        {part?.quarantinedStock ? (
                          <small
                            style={{
                              display: "block",
                              color: "var(--admin-text-muted)",
                              marginTop: 4,
                            }}
                          >
                            Part quarantine: {part.quarantinedStock}
                          </small>
                        ) : null}
                      </td>
                      <td>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {request.status === "PENDING" && (
                            <>
                              <button
                                className="admin-btn admin-btn-primary admin-btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  setConfirm({ request, action: "APPROVE" })
                                }
                              >
                                Approve
                              </button>
                              <button
                                className="admin-btn admin-btn-danger admin-btn-sm"
                                disabled={busy}
                                onClick={() => {
                                  setReason("");
                                  setConfirm({ request, action: "DENY" });
                                }}
                              >
                                Deny
                              </button>
                            </>
                          )}
                          {toIssue > 0 && (
                            <>
                              <button
                                className="admin-btn admin-btn-primary admin-btn-sm"
                                disabled={busy}
                                onClick={() => openStock(request, "HANDOVER")}
                              >
                                Handover
                              </button>
                              <button
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                disabled={busy}
                                onClick={() => openStock(request, "ISSUE")}
                              >
                                Issue
                              </button>
                            </>
                          )}
                          {outstanding > 0 && (
                            <>
                              <button
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                disabled={busy}
                                onClick={() => openStock(request, "CONSUME")}
                              >
                                Use
                              </button>
                              <button
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  openStock(request, "RETURN_UNUSED")
                                }
                              >
                                Return unused
                              </button>
                              <button
                                className="admin-btn admin-btn-danger admin-btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  openStock(request, "RETURN_DEFECTIVE")
                                }
                              >
                                Quarantine
                              </button>
                            </>
                          )}
                          {canCancel && (
                            <button
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                              disabled={busy}
                              onClick={() => {
                                setReason("");
                                setConfirm({ request, action: "CANCEL" });
                              }}
                            >
                              Cancel / release
                            </button>
                          )}
                          {["APPROVED", "PARTIALLY_ISSUED", "ISSUED"].includes(
                            request.status,
                          ) && outstanding > 0 ? (
                            <small style={{ color: "var(--admin-text-muted)" }}>
                              Resolve {outstanding} issued unit(s) before
                              cancelling.
                            </small>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 1 && (
          <div className="admin-pagination">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="admin-pagination-btns">
              <button
                className="admin-pagination-btn"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                ‹
              </button>
              <button
                className="admin-pagination-btn"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                ›
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="admin-card" style={{ padding: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 750, marginBottom: 8 }}>
          Quarantine bucket
        </h3>
        <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginBottom: 12 }}>
          Defective returns stay here — not saleable until disposition.
        </p>
        {quarantine.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
            No quarantined stock.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>SKU</th>
                  <th>Saleable</th>
                  <th>Quarantined</th>
                </tr>
              </thead>
              <tbody>
                {quarantine.map((part) => (
                  <tr key={part._id}>
                    <td>{part.name}</td>
                    <td>{part.sku || part.partNumber || "—"}</td>
                    <td>{Number(part.stock || 0)}</td>
                    <td>{Number(part.quarantinedStock || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmActionDialog
        open={Boolean(confirm)}
        title={actionTitle}
        description={actionDescription}
        confirmLabel={
          confirm?.action === "APPROVE"
            ? "Approve and reserve"
            : confirm?.action === "DENY"
              ? "Deny request"
              : "Cancel request"
        }
        busy={busy}
        destructive={confirm?.action !== "APPROVE"}
        confirmDisabled={Boolean(
          needsReason && confirm && !reason.trim(),
        )}
        onCancel={() => !busy && setConfirm(null)}
        onConfirm={() => void runReview()}
      >
        {needsReason && confirm && (
          <label className="admin-label">
            Reason required
            <textarea
              className="admin-input"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Enter the reason for this decision"
              style={{ marginTop: 6 }}
            />
          </label>
        )}
      </ConfirmActionDialog>

      <ConfirmActionDialog
        open={Boolean(stock)}
        title={actionTitle}
        description={actionDescription}
        confirmLabel={
          stock?.action === "ISSUE"
            ? "Issue stock"
            : stock?.action === "HANDOVER"
              ? "Confirm handover"
              : stock?.action === "CONSUME"
                ? "Record used"
                : stock?.action === "RETURN_UNUSED"
                  ? "Return to stock"
                  : "Move to quarantine"
        }
        busy={busy}
        destructive={stock?.action === "RETURN_DEFECTIVE"}
        confirmDisabled={Boolean(
          stock?.action === "RETURN_DEFECTIVE" && !reason.trim(),
        )}
        onCancel={() => !busy && setStock(null)}
        onConfirm={() => void runStock()}
      >
        <label className="admin-label">
          Quantity
          <input
            className="admin-input"
            type="number"
            min={1}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            style={{ marginTop: 6 }}
          />
        </label>
        {stock?.action === "RETURN_DEFECTIVE" && (
          <label className="admin-label" style={{ display: "block", marginTop: 12 }}>
            Reason required
            <textarea
              className="admin-input"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why is this part defective?"
              style={{ marginTop: 6 }}
            />
          </label>
        )}
      </ConfirmActionDialog>
    </div>
  );
}
