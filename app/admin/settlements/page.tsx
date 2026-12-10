"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import {
  listAdminTechnicians,
  listSettlements,
  prepareSettlements,
  type AdminTechnicianOption,
} from "@/app/lib/admin-settlements-api";
import type { SettlementStatus, TechnicianSettlement } from "@/app/types/settlement";
import {
  formatSettlementAmount,
  formatSettlementDate,
  settlementBadgeClass,
  settlementLabel,
  technicianIdOf,
  technicianNameOf,
} from "./settlement-ui";

const PAGE_SIZE = 20;
const STATUSES: SettlementStatus[] = [
  "PREPARING",
  "PREPARED",
  "PREPARATION_FAILED",
  "APPROVED",
  "PAYABLE",
  "REJECTED",
  "PAID",
  "RECONCILED",
  "CANCELLED",
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load settlements. Please try again.";
}

export default function AdminSettlementsPage() {
  const { token } = useAuth();
  const [settlements, setSettlements] = useState<TechnicianSettlement[]>([]);
  const [technicians, setTechnicians] = useState<AdminTechnicianOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [prepareDialogOpen, setPrepareDialogOpen] = useState(false);
  const [prepareDate, setPrepareDate] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preparationFailures, setPreparationFailures] = useState<{ technicianId: string; reason: string }[]>([]);
  const [statusFilter, setStatusFilter] = useState<SettlementStatus | "ALL">("ALL");
  const [technicianFilter, setTechnicianFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const refreshSettlements = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const rows = await listSettlements(token);
      setSettlements(Array.isArray(rows) ? rows : []);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    listSettlements(token)
      .then((rows) => { if (active) setSettlements(Array.isArray(rows) ? rows : []); })
      .catch((loadError) => { if (active) setError(errorMessage(loadError)); })
      .finally(() => { if (active) setLoading(false); });
    listAdminTechnicians(token)
      .then((rows) => { if (active) setTechnicians(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (active) setTechnicians([]); });
    return () => { active = false; };
  }, [token]);

  const technicianNames = useMemo(
    () => Object.fromEntries(technicians.map((technician) => [technician._id, technician.name])),
    [technicians],
  );

  const filtered = useMemo(() => settlements.filter((settlement) => {
    if (statusFilter !== "ALL" && settlement.status !== statusFilter) return false;
    if (technicianFilter !== "ALL" && technicianIdOf(settlement) !== technicianFilter) return false;
    if (fromDate && settlement.settlementDate < fromDate) return false;
    if (toDate && settlement.settlementDate > toDate) return false;
    return true;
  }), [settlements, statusFilter, technicianFilter, fromDate, toDate]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const runPreparation = async () => {
    if (!token) return;
    setPreparing(true);
    setError("");
    try {
      const result = await prepareSettlements(token, prepareDate ? { settlementDate: prepareDate } : {});
      setPrepareDialogOpen(false);
      setPreparationFailures(result.errors);
      const failed = result.errors.length;
      setNotice(
        `Preparation finished for ${result.settlementDate}: ${result.settlements.length} settlement record${result.settlements.length === 1 ? "" : "s"} returned from ${result.candidateTechnicians} earning technician${result.candidateTechnicians === 1 ? "" : "s"}.${failed ? ` ${failed} technician preparation${failed === 1 ? "" : "s"} failed.` : result.candidateTechnicians === 0 ? " No earnings were found in this date window." : ""}`,
      );
      await refreshSettlements();
    } catch (prepareError) {
      setError(errorMessage(prepareError));
      setPrepareDialogOpen(false);
    } finally {
      setPreparing(false);
    }
  };

  const clearFilters = () => {
    setStatusFilter("ALL");
    setTechnicianFilter("ALL");
    setFromDate("");
    setToDate("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22, padding: "0 8px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>Technician Settlements</h2>
          <p style={{ color: "var(--admin-text-dim)", fontSize: 13, marginTop: 5 }}>
            Review prepared earnings, payment records, and reconciliation status.
          </p>
        </div>
        <button className="admin-btn admin-btn-primary" onClick={() => { setNotice(""); setPreparationFailures([]); setPrepareDate(""); setPrepareDialogOpen(true); }} disabled={preparing}>
          <RefreshCw size={16} aria-hidden="true" /> Prepare settlements
        </button>
      </div>

      {notice && <div role="status" className="admin-card" style={{ padding: "12px 16px", color: "var(--admin-success)" }}>{notice}</div>}
      {preparationFailures.length > 0 && <div role="alert" className="admin-card" style={{ padding: 16, borderColor: "var(--admin-error)" }}>
        <strong style={{ color: "var(--admin-error)" }}>Some technician settlements could not be prepared</strong>
        <ul style={{ display: "grid", gap: 6, marginTop: 8, paddingLeft: 20 }}>
          {preparationFailures.map((failure) => <li key={failure.technicianId} style={{ fontSize: 13 }}>
            {technicianNames[failure.technicianId] || failure.technicianId}: {failure.reason}
          </li>)}
        </ul>
      </div>}
      {error && (
        <div role="alert" className="admin-card" style={{ padding: 16, borderColor: "var(--admin-error)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ color: "var(--admin-error)" }}>{error}</span>
            <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => void refreshSettlements()}>Try again</button>
          </div>
        </div>
      )}

      <div className="admin-card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, padding: 18 }}>
        <label>
          <span className="admin-label">Lifecycle status</span>
          <select className="admin-input" value={statusFilter} onChange={(event) => { setPage(1); setStatusFilter(event.target.value as SettlementStatus | "ALL"); }}>
            <option value="ALL">All statuses</option>
            {STATUSES.map((status) => <option key={status} value={status}>{settlementLabel(status)}</option>)}
          </select>
        </label>
        <label>
          <span className="admin-label">Technician</span>
          <select className="admin-input" value={technicianFilter} onChange={(event) => { setPage(1); setTechnicianFilter(event.target.value); }}>
            <option value="ALL">All technicians</option>
            {technicians.map((technician) => <option key={technician._id} value={technician._id}>{technician.name}</option>)}
          </select>
        </label>
        <label>
          <span className="admin-label">Period from</span>
          <span style={{ position: "relative", display: "block" }}>
            <CalendarDays size={15} style={{ position: "absolute", top: 13, left: 12, color: "var(--admin-text-muted)" }} aria-hidden="true" />
            <input aria-label="Period from" className="admin-input" type="date" value={fromDate} onChange={(event) => { setPage(1); setFromDate(event.target.value); }} style={{ paddingLeft: 36 }} />
          </span>
        </label>
        <label>
          <span className="admin-label">Period to</span>
          <span style={{ position: "relative", display: "block" }}>
            <CalendarDays size={15} style={{ position: "absolute", top: 13, left: 12, color: "var(--admin-text-muted)" }} aria-hidden="true" />
            <input aria-label="Period to" className="admin-input" type="date" value={toDate} onChange={(event) => { setPage(1); setToDate(event.target.value); }} style={{ paddingLeft: 36 }} />
          </span>
        </label>
        <div style={{ display: "flex", alignItems: "end" }}>
          <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => { setPage(1); clearFilters(); }}>Clear filters</button>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>{filtered.length} settlement{filtered.length === 1 ? "" : "s"}</span>
        <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => void refreshSettlements()} disabled={loading}>
          <RefreshCw size={14} aria-hidden="true" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Loading settlements…</p></div>
      ) : visibleRows.length === 0 ? (
        <div className="admin-empty">
          <span className="material-symbols-outlined" aria-hidden="true">payments</span>
          <h3>{settlements.length ? "No settlements match these filters" : "No settlements yet"}</h3>
          <p>{settlements.length ? "Adjust the filters or clear them to see more records." : "Prepare settlements to create records from eligible technician earnings."}</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr>
              <th>Technician</th><th>Period</th><th>Net payable</th><th>Lifecycle</th><th>Payment</th><th>Reconciliation</th><th aria-label="Actions" />
            </tr></thead>
            <tbody>
              {visibleRows.map((settlement) => (
                <tr key={settlement._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{technicianNameOf(settlement, technicianNames)}</div>
                    <small style={{ color: "var(--admin-text-muted)" }}>{technicianIdOf(settlement)}</small>
                  </td>
                  <td><div>{settlement.settlementDate}</div><small style={{ color: "var(--admin-text-muted)" }}>Cutoff {formatSettlementDate(settlement.cutoffAt)}</small></td>
                  <td style={{ fontWeight: 700 }}>{formatSettlementAmount(settlement.netPayable, settlement.currency)}</td>
                  <td><span className={`admin-badge ${settlementBadgeClass(settlement.status)}`}>{settlementLabel(settlement.status)}</span></td>
                  <td><span className={`admin-badge ${settlementBadgeClass(settlement.paymentStatus)}`}>{settlementLabel(settlement.paymentStatus)}</span></td>
                  <td><span className={`admin-badge ${settlementBadgeClass(settlement.reconciliationStatus)}`}>{settlementLabel(settlement.reconciliationStatus)}</span></td>
                  <td><Link className="admin-btn admin-btn-secondary admin-btn-sm" href={`/admin/settlements/${encodeURIComponent(settlement._id)}`}>Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="admin-pagination">
          <span>Page {page} of {pageCount}</span>
          <div className="admin-pagination-btns">
            <button className="admin-pagination-btn" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16} /></button>
            <button className="admin-pagination-btn" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}><ChevronRight size={16} /></button>
          </div>
        </div>
      )}

      <ConfirmActionDialog
        open={prepareDialogOpen}
        title="Prepare settlements?"
        description={prepareDate
          ? `Prepare only earnings from the ${prepareDate} IST day. Existing technician settlement records are handled idempotently.`
          : "The batch uses the previous IST calendar day’s earnedAt window. Existing technician settlement records are handled idempotently."}
        confirmLabel="Prepare settlements"
        busy={preparing}
        onCancel={() => !preparing && setPrepareDialogOpen(false)}
        onConfirm={() => void runPreparation()}
      >
        <label style={{ display: "grid", gap: 6 }}>
          <span className="admin-label">Settlement date (optional)</span>
          <input className="admin-input" type="date" value={prepareDate} onChange={(event) => setPrepareDate(event.target.value)} />
          <small style={{ color: "var(--admin-text-dim)" }}>Leave blank for the previous IST day. Choose an earlier date to recover a missed batch.</small>
        </label>
      </ConfirmActionDialog>
    </div>
  );
}
