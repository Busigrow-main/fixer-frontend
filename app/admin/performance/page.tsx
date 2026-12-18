"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { listAdminTechnicians, type AdminTechnicianOption } from "@/app/lib/admin-settlements-api";
import { listPerformanceSummaries } from "@/app/lib/admin-performance-api";
import type { PerformanceSummary, PerformanceSummaryList, PerformanceSummaryQuery } from "@/app/types/performance-summary";
import { ErrorState, formatAmount, formatDuration, GenerationBadge } from "./performance-ui";

const PAGE_SIZE = 20;
const emptyPage: PerformanceSummaryList = { data: [], total: 0, page: 1, limit: PAGE_SIZE };
type Filters = Pick<PerformanceSummaryQuery, "fromDate" | "toDate" | "technicianId" | "serviceType">;

export default function AdminPerformancePage() {
  const { token } = useAuth();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<Filters>({});
  const [technicians, setTechnicians] = useState<AdminTechnicianOption[]>([]);
  const [result, setResult] = useState(emptyPage);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const reload = useCallback(async (nextPage: number, filters: Filters = appliedFilters) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await listPerformanceSummaries(token, { ...filters, page: nextPage, limit: PAGE_SIZE });
      setResult(response);
      setPage(response.page);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load performance reports.");
    } finally {
      setLoading(false);
    }
  }, [token, appliedFilters]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    listPerformanceSummaries(token, { page: 1, limit: PAGE_SIZE })
      .then((response) => { if (active) { setResult(response); setPage(response.page); } })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load performance reports."); })
      .finally(() => { if (active) setLoading(false); });
    listAdminTechnicians(token).then((rows) => { if (active) setTechnicians(rows); }).catch(() => { if (active) setTechnicians([]); });
    return () => { active = false; };
  }, [token]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const filters: Filters = {
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
      ...(technicianId ? { technicianId } : {}),
      ...(serviceType.trim() ? { serviceType: serviceType.trim() } : {}),
    };
    setAppliedFilters(filters);
    setPage(1);
    void reload(1, filters);
  };

  const clearFilters = () => {
    setFromDate(""); setToDate(""); setTechnicianId(""); setServiceType("");
    setAppliedFilters({}); setPage(1); void reload(1, {});
  };
  const pageCount = Math.max(1, Math.ceil(result.total / (result.limit || PAGE_SIZE)));

  return <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: "0 8px" }}>
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>Service Performance</h2>
      <p style={{ color: "var(--admin-text-dim)", fontSize: 13, marginTop: 5 }}>Historical daily service, technician and settlement summaries.</p>
    </div>

    <form className="admin-card" onSubmit={applyFilters} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14, alignItems: "end", padding: 18 }}>
      <label><span className="admin-label">From date</span><input className="admin-input" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label>
      <label><span className="admin-label">To date</span><input className="admin-input" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></label>
      <label><span className="admin-label">Technician</span><select className="admin-input" value={technicianId} onChange={(event) => setTechnicianId(event.target.value)}><option value="">All technicians</option>{technicians.map((technician) => <option key={technician._id} value={technician._id}>{technician.name}</option>)}</select></label>
      <label><span className="admin-label">Service category</span><input className="admin-input" value={serviceType} onChange={(event) => setServiceType(event.target.value)} placeholder="For example REPAIR" /></label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="admin-btn admin-btn-primary" type="submit" disabled={loading}>Apply filters</button>{Object.keys(appliedFilters).length > 0 && <button className="admin-btn admin-btn-ghost" type="button" onClick={clearFilters}>Clear</button>}</div>
    </form>

    {error && <ErrorState message={error} retry={() => void reload(page)} />}
    {loading ? <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Loading performance reports…</p></div> : result.data.length === 0 ? (
      <div className="admin-empty"><span className="material-symbols-outlined" aria-hidden="true">query_stats</span><h3>No performance reports found</h3><p>Try another date or filter. Failed and in-progress report records remain visible when available.</p></div>
    ) : <>
      <div style={{ color: "var(--admin-text-dim)", fontSize: 13 }}>{result.total} daily report{result.total === 1 ? "" : "s"}</div>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Date</th><th>Jobs</th><th>Completion</th><th>Backlog age</th><th>Technician earnings</th><th>Settlements / exceptions</th><th>Generation</th><th /></tr></thead>
        <tbody>{result.data.map((summary) => <SummaryRow key={summary._id} summary={summary} />)}</tbody>
      </table></div>
      {pageCount > 1 && <div className="admin-pagination"><span>Page {page} of {pageCount}</span><div className="admin-pagination-btns">
        <button className="admin-pagination-btn" aria-label="Previous page" disabled={loading || page <= 1} onClick={() => void reload(page - 1)} title="Previous page">‹</button>
        <button className="admin-pagination-btn" aria-label="Next page" disabled={loading || page >= pageCount} onClick={() => void reload(page + 1)} title="Next page">›</button>
      </div></div>}
    </>}
  </div>;
}

function SummaryRow({ summary }: { summary: PerformanceSummary }) {
  return <tr>
    <td><Link href={`/admin/performance/${encodeURIComponent(summary.businessDate)}`} style={{ fontWeight: 700 }}>{summary.businessDate}</Link></td>
    <td><strong>{summary.totalJobs}</strong><small style={{ display: "block", color: "var(--admin-text-muted)" }}>{summary.completedJobs} completed · {summary.pendingJobs} pending · {summary.cancelledJobs} cancelled</small></td>
    <td>{summary.completionRate}%</td>
    <td>{formatDuration(summary.backlogAgeAverageMs)}<small style={{ display: "block", color: "var(--admin-text-muted)" }}>{summary.backlogAgeJobs} open jobs</small></td>
    <td>{formatAmount(summary.totalTechnicianEarnings)}</td>
    <td><small>Prepared {summary.totalSettlementsPrepared} · Approved {summary.totalSettlementsApproved} · Paid {summary.totalSettlementsPaid}</small><small style={{ display: "block", color: "var(--admin-text-muted)" }}>Failed {summary.failedSettlementPreparations} · Disputed {summary.disputedSettlements}</small></td>
    <td><GenerationBadge status={summary.generationStatus} /></td>
    <td><Link className="admin-btn admin-btn-secondary admin-btn-sm" href={`/admin/performance/${encodeURIComponent(summary.businessDate)}`}>Details</Link></td>
  </tr>;
}
