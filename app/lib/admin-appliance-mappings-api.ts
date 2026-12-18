import { apiFetch } from "@/app/lib/api-client";
import type { CustomerApplianceMapping, ApplianceMappingSearchResult, ApplianceServiceTimeline, CustomerServiceHistory } from "@/app/types/customer-history";

const MAPPINGS_ROUTE = "/api/v1/admin/appliance-mappings";

export interface ApplianceMappingListResponse {
  data: CustomerApplianceMapping[];
  total: number;
  page: number;
  limit: number;
}

export interface MapApplianceRequest {
  phone: string;
  serialNumber: string;
  brand?: string;
  modelNumber?: string;
  bookingId?: string;
}

export function listApplianceMappings(token: string, page = 1, limit = 20): Promise<ApplianceMappingListResponse> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiFetch(`${MAPPINGS_ROUTE}?${query}`, { token });
}

export function searchApplianceMappingsByPhone(token: string, phone: string): Promise<ApplianceMappingSearchResult> {
  const query = new URLSearchParams({ phone });
  return apiFetch(`${MAPPINGS_ROUTE}/search?${query}`, { token });
}

export function getApplianceMappingBySerial(token: string, serial: string): Promise<CustomerApplianceMapping> {
  return apiFetch(`${MAPPINGS_ROUTE}/by-serial/${encodeURIComponent(serial)}`, { token });
}

export function mapApplianceToCustomer(token: string, request: MapApplianceRequest): Promise<CustomerApplianceMapping> {
  return apiFetch(`${MAPPINGS_ROUTE}/map`, { method: "POST", token, body: request });
}

export function addAppliancePhone(token: string, serial: string, phone: string): Promise<CustomerApplianceMapping> {
  return apiFetch(`${MAPPINGS_ROUTE}/${encodeURIComponent(serial)}/phones`, {
    method: "POST",
    token,
    body: { phone },
  });
}

export function getCustomerServiceHistory(
  token: string,
  customerId: string,
  page = 1,
  limit = 20,
  phone?: string,
): Promise<CustomerServiceHistory> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (phone?.trim()) query.set('phone', phone.trim());
  return apiFetch(`/api/v1/admin/customers/${encodeURIComponent(customerId)}/service-history?${query}`, { token });
}

export function getApplianceServiceTimeline(token: string, serial: string, page = 1, limit = 20): Promise<ApplianceServiceTimeline> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiFetch(`/api/v1/admin/appliance-mappings/by-serial/${encodeURIComponent(serial)}/timeline?${query}`, { token });
}
