import type { ApiRequestOptions } from "@/app/lib/api-client";
import type { InventoryPart, PaginatedResponse, PartInventoryTransaction, TechnicianJob, TechnicianJobSheet, TechnicianPartRequest } from "@/app/types/technician";

export type TechnicianRequest = <T>(route: string, options?: ApiRequestOptions) => Promise<T>;
const query = (values: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => { if (value !== undefined && value !== "") params.set(key, String(value)); });
  return params.toString();
};

export const technicianApi = (request: TechnicianRequest) => ({
  jobs: (filter?: string) => request<TechnicianJob[]>(`/v1/jobs${filter ? `?${query({ filter })}` : ""}`),
  availableJobs: () => request<TechnicianJob[]>("/v1/jobs/available"),
  job: (id: string) => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}`),
  claim: (id: string) => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}/claim`, { method: "POST" }),
  accept: (id: string) => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}/accept`, { method: "POST" }),
  reject: (id: string, reason: string) => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}/reject`, { method: "POST", body: { reason } }),
  updateStatus: (id: string, status: string, fixxerCode?: string) => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}/status`, { method: "POST", body: { status, ...(fixxerCode ? { fixxerCode } : {}) } }),
  arrival: (id: string, lat: number, lng: number) => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}/arrival`, { method: "POST", body: { lat, lng } }),
  jobSheet: (id: string) => request<TechnicianJobSheet>(`/v1/jobs/${encodeURIComponent(id)}/job-sheet`),
  saveJobSheet: (id: string, body: unknown) => request<TechnicianJobSheet>(`/v1/jobs/${encodeURIComponent(id)}/job-sheet`, { method: "PUT", body }),
  visit: (id: string, body: unknown) => request(`/v1/jobs/${encodeURIComponent(id)}/visits`, { method: "POST", body }),
  inventory: (params: { q?: string; category?: string; page?: number; limit?: number }) => request<{ data: InventoryPart[]; total: number }>(`/v1/spare-parts?${query(params)}`),
  addPart: (jobId: string, visitId: string, body: unknown) => request(`/v1/jobs/${encodeURIComponent(jobId)}/visits/${encodeURIComponent(visitId)}/parts`, { method: "POST", body }),
  partRequests: (jobId: string, page = 1, limit = 100) => request<PaginatedResponse<TechnicianPartRequest>>(`/v1/jobs/${encodeURIComponent(jobId)}/part-requests?${query({ page, limit })}`),
  createPartRequest: (jobId: string, body: { visitId: string; sparePartId: string; quantity: number; idempotencyKey: string }) => request<TechnicianPartRequest>(`/v1/jobs/${encodeURIComponent(jobId)}/part-requests`, { method: "POST", body }),
  issuePartRequest: (jobId: string, requestId: string, body: { quantity: number; idempotencyKey: string }) => request(`/v1/jobs/${encodeURIComponent(jobId)}/part-requests/${encodeURIComponent(requestId)}/issue`, { method: "POST", body }),
  consumePartRequest: (jobId: string, requestId: string, body: { quantity: number; idempotencyKey: string; serialNumber?: string; warrantyMonths?: number }) => request(`/v1/jobs/${encodeURIComponent(jobId)}/part-requests/${encodeURIComponent(requestId)}/consume`, { method: "POST", body }),
  returnPartRequest: (jobId: string, requestId: string, body: { quantity: number; condition: "UNUSED" | "DEFECTIVE"; reason?: string; idempotencyKey: string }) => request(`/v1/jobs/${encodeURIComponent(jobId)}/part-requests/${encodeURIComponent(requestId)}/returns`, { method: "POST", body }),
  returnPart: (jobId: string, visitId: string, usageId: string, body: unknown) => request(`/v1/jobs/${encodeURIComponent(jobId)}/visits/${encodeURIComponent(visitId)}/parts/${encodeURIComponent(usageId)}/returns`, { method: "POST", body }),
  removePart: (jobId: string, visitId: string, usageId: string) => request(`/v1/jobs/${encodeURIComponent(jobId)}/visits/${encodeURIComponent(visitId)}/parts/${encodeURIComponent(usageId)}`, { method: "DELETE" }),
  transactions: (page: number, limit = 20) => request<PaginatedResponse<PartInventoryTransaction>>(`/v1/jobs/part-transactions?${query({ page, limit })}`),
  generateOtp: (id: string) => request<{ sent: boolean; devOtp?: string }>(`/v1/jobs/${encodeURIComponent(id)}/generate-otp`, { method: "POST" }),
  verifyOtp: (id: string, otp: string) => request(`/v1/jobs/${encodeURIComponent(id)}/verify-otp`, { method: "POST", body: { otp } }),
  signature: (id: string, signatureUrl: string) => request(`/v1/jobs/${encodeURIComponent(id)}/customer-signature`, { method: "POST", body: { signatureUrl } }),
  completion: (id: string, body: unknown) => request(`/v1/jobs/${encodeURIComponent(id)}/completion`, { method: "POST", body }),
  payment: (id: string, method: "CASH" | "UPI" | "CARD") => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}/payment`, { method: "POST", body: { method } }),
  close: (id: string) => request<TechnicianJob>(`/v1/jobs/${encodeURIComponent(id)}/close`, { method: "POST" }),
});

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
