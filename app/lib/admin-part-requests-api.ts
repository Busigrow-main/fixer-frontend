import { apiFetch } from "@/app/lib/api-client";
import type { PaginatedResponse, TechnicianPartRequest, TechnicianPartRequestStatus } from "@/app/types/technician";

const ROUTE = "/api/v1/admin/part-requests";

export function listAdminPartRequests(
  token: string,
  options: { status?: TechnicianPartRequestStatus | "ALL"; page?: number; limit?: number } = {},
): Promise<PaginatedResponse<TechnicianPartRequest>> {
  const query = new URLSearchParams({ page: String(options.page || 1), limit: String(options.limit || 20) });
  if (options.status && options.status !== "ALL") query.set("status", options.status);
  return apiFetch(`${ROUTE}?${query}`, { token });
}

export function approveAdminPartRequest(token: string, requestId: string): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/approve`, { method: "POST", token });
}

export function denyAdminPartRequest(token: string, requestId: string, reason: string): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/deny`, { method: "POST", token, body: { reason } });
}

export function cancelAdminPartRequest(token: string, requestId: string, reason: string): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/cancel`, { method: "POST", token, body: { reason } });
}
