"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { listAdminTechnicians, type AdminTechnicianOption } from "@/app/lib/admin-settlements-api";
import { generatePerformanceSummary, getPerformanceSummary } from "@/app/lib/admin-performance-api";
import type { PerformanceSummary } from "@/app/types/performance-summary";
import { ErrorState, formatAmount, formatDuration, formatTimestamp, GenerationBadge, MetricCard, MetricGrid } from "../performance-ui";

function idText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const record = value as { name?: unknown; _id?: unknown; id?: unknown };
    if (typeof record.name === "string") return record.name;
    if (typeof record._id === "string") return record._id;
    if (typeof record.id === "string") return record.id;
  }
  return "—";
}

export default function AdminPerformanceDetailPage() {
  const params = useParams<{ date: string }>();
  const date = Array.isArray(params.date) ? params.date[0] : params.date;
  const { token } = useAuth();
  const [summary, setSummary] = useState<PerformanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [technicians, setTechnicians] = useState<AdminTechnicianOption[]>([]);
  const [technicianId, setTechnicianId] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async (filters: { technicianId?: string; serviceType?: string } = {}) => {
    if (!token || !date) return;
    setLoading(true);
    setError("");
    try { setSummary(await getPerformanceSummary(token, date, filters)); }
    catch (cause) { setSummary(null); setError(cause instanceof Error ? cause.message : "Could not load this daily report."); }
    finally { setLoading(false); }
  }, [token, date]);

  useEffect(() => {
    if (!token || !date) return;
    let active = true;
    getPerformanceSummary(token, date)
      .then((row) => { if (active) setSummary(row); })
      .catch((cause: unknown) => { if (active) { setSummary(null); setError(cause instanceof Error ? cause.message : "Could not load this daily report."); } })
      .finally(() => { if (active) setLoading(false); });
    listAdminTechnicians(token).then((rows) => { if (active) setTechnicians(rows); }).catch(() => { if (active) setTechnicians([]); });
    return () => { active = false; };
  }, [token, date]);

  const applyBreakdownFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void reload({ ...(technicianId ? { technicianId } : {}), ...(serviceType.trim() ? { serviceType: serviceType.trim() } : {}) });
  };

  const retryGeneration = async () => {
    if (!token || !date || busy || !window.confirm(`Retry generation for ${date}?`)) return;
    setBusy(true);
    setError("");
    try {
      const result = await generatePerformanceSummary(token, date);
      setSummary(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not retry this report.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Loading daily report…</p></div>;
  if (!summary) return <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: "0 8px" }}>
    <Link className="admin-btn admin-btn-secondary admin-btn-sm" style={{ alignSelf: "flex-start" }} href="/admin/performance">← Performance reports</Link>
    <ErrorState message={error || "No report exists for this date. Reports are available after generation completes."} retry={() => void reload()} />
  </div>;

  return <div style={{ display: "flex", flexDirection: "column", gap: 22, padding: "0 8px" }}>
    <Link className="admin-btn admin-btn-secondary admin-btn-sm" style={{ alignSelf: "flex-start" }} href="/admin/performance">← All performance reports</Link>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
      <div><h2 style={{ fontSize: 24, fontWeight: 800 }}>Daily performance · {summary.businessDate}</h2><p style={{ color: "var(--admin-text-dim)", fontSize: 13, marginTop: 5 }}>Business day in {summary.timeZone}</p></div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}><GenerationBadge status={summary.generationStatus} />{summary.generationStatus === "FAILED" && <button className="admin-btn admin-btn-primary admin-btn-sm" disabled={busy} onClick={() => void retryGeneration()}>{busy ? "Retrying…" : "Retry generation"}</button>}</div>
    </div>
    <form className="admin-card" onSubmit={applyBreakdownFilters} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, alignItems: "end", padding: 16 }}>
      <label><span className="admin-label">Technician breakdown</span><select className="admin-input" value={technicianId} onChange={(event) => setTechnicianId(event.target.value)}><option value="">All technicians</option>{technicians.map((technician) => <option key={technician._id} value={technician._id}>{technician.name}</option>)}</select></label>
      <label><span className="admin-label">Service category</span><input className="admin-input" value={serviceType} onChange={(event) => setServiceType(event.target.value)} placeholder="For example REPAIR" /></label>
      <button className="admin-btn admin-btn-secondary" type="submit" disabled={loading}>Apply breakdown filters</button>
    </form>
    <MetricGrid>
      <MetricCard label="Total jobs" value={summary.totalJobs} />
      <MetricCard label="Completed" value={summary.completedJobs} />
      <MetricCard label="Pending" value={summary.pendingJobs} />
      <MetricCard label="Cancelled" value={summary.cancelledJobs} />
      <MetricCard label="Completion rate" value={`${summary.completionRate}%`} />
      <MetricCard label="Technician earnings" value={formatAmount(summary.totalTechnicianEarnings)} />
      <MetricCard label="Backlog age" value={formatDuration(summary.backlogAgeAverageMs)} detail={`${summary.backlogAgeJobs} eligible open jobs`} />
      <MetricCard label="Assignment delay" value={formatDuration(summary.assignmentDelayAverageMs)} detail={`${summary.assignmentDelayJobs} first assignments`} />
      <MetricCard label="Completion time" value={formatDuration(summary.completionTimeAverageMs)} detail={`${summary.completionTimeJobs} valid closures`} />
      <MetricCard label="Parts wait" value={formatDuration(summary.partsWaitAverageMs)} detail={summary.partsWaitAverageMs == null ? "Requires explicit WAIT_STARTED / PARTS_AVAILABLE events" : `${summary.partsWaitJobs} jobs · ${summary.partsWaitIntervals} intervals`} />
      <MetricCard label="Repeat repair rate" value={summary.repeatRepairRate == null ? "Unavailable" : `${summary.repeatRepairRate}%`} detail={`${summary.repeatRepairJobs} / ${summary.repeatRepairEligibleJobs} eligible completed repairs`} />
      <MetricCard label="First-visit completion" value={summary.firstVisitCompletionRate == null ? "Unavailable" : `${summary.firstVisitCompletionRate}%`} detail={`${summary.firstVisitCompletedJobs} / ${summary.firstVisitEligibleJobs} eligible closed jobs`} />
      <MetricCard label="Feedback average" value={summary.averageFeedbackRating == null ? "Unavailable" : summary.averageFeedbackRating.toFixed(2)} detail={`${summary.feedbackRatingCount} submitted ratings`} />
    </MetricGrid>
    <section className="admin-card" style={{ padding: 18 }}>
      <h3 style={{ fontSize: 17, fontWeight: 750, marginBottom: 14 }}>Settlement summary</h3>
      <MetricGrid>
        <MetricCard label="Prepared" value={summary.totalSettlementsPrepared} />
        <MetricCard label="Approved" value={summary.totalSettlementsApproved} />
        <MetricCard label="Paid" value={summary.totalSettlementsPaid} />
        <MetricCard label="Failed preparations" value={summary.failedSettlementPreparations} />
        <MetricCard label="Disputed" value={summary.disputedSettlements} />
      </MetricGrid>
    </section>
    {summary.generationFailureReason && <div role="alert" className="admin-card" style={{ padding: 16, color: "var(--admin-error)" }}>Generation failed: {summary.generationFailureReason}</div>}
    <section>
      <h3 style={{ fontSize: 17, fontWeight: 750, marginBottom: 10 }}>Technician performance</h3>
      {!summary.technicianBreakdown.length ? <div className="admin-empty"><p>No technician breakdown for this day.</p></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Technician</th><th>Completed jobs</th><th>Earnings</th></tr></thead><tbody>{summary.technicianBreakdown.map((row, i) => <tr key={`${idText(row.technicianId)}-${i}`}><td>{idText(row.technicianId)}</td><td>{row.completedJobs}</td><td>{formatAmount(row.earnings)}</td></tr>)}</tbody></table></div>}
    </section>
    <section>
      <h3 style={{ fontSize: 17, fontWeight: 750, marginBottom: 10 }}>Service-category breakdown</h3>
      {!summary.serviceBreakdown.length ? <div className="admin-empty"><p>No service breakdown for this day.</p></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Service</th><th>Total jobs</th><th>Completed</th><th>Cancelled</th></tr></thead><tbody>{summary.serviceBreakdown.map((row, i) => <tr key={`${idText(row.serviceId)}-${row.serviceType || ""}-${i}`}><td>{row.serviceType || idText(row.serviceId)}</td><td>{row.totalJobs}</td><td>{row.completedJobs}</td><td>{row.cancelledJobs}</td></tr>)}</tbody></table></div>}
    </section>
    <section className="admin-card" style={{ padding: 18 }}>
      <h3 style={{ fontSize: 17, fontWeight: 750, marginBottom: 12 }}>Report generation</h3>
      <p style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>Window: {formatTimestamp(summary.windowStart)} – {formatTimestamp(summary.windowEnd)}</p>
      <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 6 }}>Generated record: {formatTimestamp(summary.createdAt)}{summary.updatedAt ? ` · Updated ${formatTimestamp(summary.updatedAt)}` : ""}</p>
    </section>
  </div>;
}
