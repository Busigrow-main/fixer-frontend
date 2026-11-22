import { apiFetch } from "@/app/lib/api-client";
import type { PerformanceSummary, PerformanceSummaryList, PerformanceSummaryQuery } from "@/app/types/performance-summary";

const ROUTE = "/api/v1/admin/performance-summaries";

export function listPerformanceSummaries(token: string, query: PerformanceSummaryQuery = {}): Promise<PerformanceSummaryList> {
  const params = new URLSearchParams();
  for (const key of ["date", "fromDate", "toDate", "technicianId", "serviceType", "page", "limit"] as const) {
    const value = query[key];
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const suffix = params.size ? `?${params.toString()}` : "";
  return apiFetch(`${ROUTE}${suffix}`, { token });
}

export function getPerformanceSummary(token: string, date: string, query: PerformanceSummaryQuery = {}): Promise<PerformanceSummary> {
  const params = new URLSearchParams();
  for (const key of ["technicianId", "serviceType"] as const) {
    const value = query[key];
    if (value) params.set(key, value);
  }
  const suffix = params.size ? `?${params.toString()}` : "";
  return apiFetch(`${ROUTE}/${encodeURIComponent(date)}${suffix}`, { token });
}

export function generatePerformanceSummary(token: string, date: string): Promise<PerformanceSummary> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(date)}/generate`, { method: "POST", token });
}
