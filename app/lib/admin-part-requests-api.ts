import { apiFetch } from "@/app/lib/api-client";
import type {
  InventoryPart,
  PaginatedResponse,
  TechnicianPartRequest,
  TechnicianPartRequestStatus,
} from "@/app/types/technician";

const ROUTE = "/api/v1/admin/part-requests";

export function listAdminPartRequests(
  token: string,
  options: { status?: TechnicianPartRequestStatus | "ALL"; page?: number; limit?: number } = {},
): Promise<PaginatedResponse<TechnicianPartRequest>> {
  const query = new URLSearchParams({
    page: String(options.page || 1),
    limit: String(options.limit || 20),
  });
  if (options.status && options.status !== "ALL") query.set("status", options.status);
  return apiFetch(`${ROUTE}?${query}`, { token });
}

export function approveAdminPartRequest(
  token: string,
  requestId: string,
): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/approve`, { method: "POST", token });
}

export function denyAdminPartRequest(
  token: string,
  requestId: string,
  reason: string,
): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/deny`, {
    method: "POST",
    token,
    body: { reason },
  });
}

export function cancelAdminPartRequest(
  token: string,
  requestId: string,
  reason: string,
): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/cancel`, {
    method: "POST",
    token,
    body: { reason },
  });
}

export function issueAdminPartRequest(
  token: string,
  requestId: string,
  body: { quantity: number; idempotencyKey: string },
): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/issue`, {
    method: "POST",
    token,
    body,
  });
}

export function handoverAdminPartRequest(
  token: string,
  requestId: string,
  body: { quantity: number; idempotencyKey: string; rev?: number },
): Promise<{ request: TechnicianPartRequest; replayed?: boolean }> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/handover`, {
    method: "PUT",
    token,
    body,
  });
}

export function listAdminPartQuarantine(
  token: string,
  options: { page?: number; limit?: number } = {},
): Promise<
  PaginatedResponse<InventoryPart & { quarantinedStock?: number; reservedStock?: number }>
> {
  const query = new URLSearchParams({
    page: String(options.page || 1),
    limit: String(options.limit || 20),
  });
  return apiFetch(`${ROUTE}/quarantine?${query}`, { token });
}

export function consumeAdminPartRequest(
  token: string,
  requestId: string,
  body: {
    quantity: number;
    idempotencyKey: string;
    serialNumber?: string;
    warrantyMonths?: number;
  },
): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/consume`, {
    method: "POST",
    token,
    body,
  });
}

export function returnAdminPartRequest(
  token: string,
  requestId: string,
  body: {
    quantity: number;
    idempotencyKey: string;
    condition: "UNUSED" | "DEFECTIVE";
    reason?: string;
  },
): Promise<TechnicianPartRequest> {
  return apiFetch(`${ROUTE}/${encodeURIComponent(requestId)}/returns`, {
    method: "POST",
    token,
    body,
  });
}
