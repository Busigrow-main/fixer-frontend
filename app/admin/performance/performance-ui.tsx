import type { ReactNode } from "react";
import type { PerformanceSummaryGenerationStatus } from "@/app/types/performance-summary";

export function formatAmount(value: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
}

export function formatTimestamp(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function formatDuration(ms?: number | null): string {
  if (ms == null || !Number.isFinite(ms)) return "Unavailable";
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return [days ? `${days}d` : "", hours ? `${hours}h` : "", `${minutes}m`].filter(Boolean).join(" ");
}

export function generationBadgeClass(status: PerformanceSummaryGenerationStatus): string {
  return status === "COMPLETED" ? "admin-badge-success" : status === "FAILED" ? "admin-badge-error" : "admin-badge-warning";
}

export function MetricCard({ label, value, detail }: { label: string; value: ReactNode; detail?: string }) {
  return <div className="admin-card" style={{ padding: 18, minWidth: 0 }}>
    <div style={{ color: "var(--admin-text-muted)", fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase" }}>{label}</div>
    <div style={{ color: "var(--admin-text)", fontSize: 24, fontWeight: 800, marginTop: 8, overflowWrap: "anywhere" }}>{value}</div>
    {detail && <div style={{ color: "var(--admin-text-dim)", fontSize: 12, marginTop: 5 }}>{detail}</div>}
  </div>;
}

export function GenerationBadge({ status }: { status: PerformanceSummaryGenerationStatus }) {
  return <span className={`admin-badge ${generationBadgeClass(status)}`}>{status.replaceAll("_", " ")}</span>;
}

export function MetricGrid({ children }: { children: ReactNode }) {
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))", gap: 12 }}>{children}</div>;
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="admin-card" role="alert" style={{ padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
    <span style={{ color: "var(--admin-error)" }}>{message}</span>
    <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={retry}>Try again</button>
  </div>;
}
