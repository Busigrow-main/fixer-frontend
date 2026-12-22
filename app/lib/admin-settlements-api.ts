import { apiFetch } from "@/app/lib/api-client";
import type {
  PrepareSettlementsRequest,
  PrepareSettlementsResult,
  AddSettlementAdjustmentRequest,
  MarkSettlementPayableRequest,
  ReconcileSettlementRequest,
  RecordSettlementPaymentRequest,
  RejectSettlementRequest,
  TechnicianSettlement,
} from "@/app/types/settlement";

const SETTLEMENTS_ROUTE = "/v1/admin/settlements";

export interface AdminTechnicianOption {
  _id: string;
  name: string;
  phone?: string;
}

export function listSettlements(token: string): Promise<TechnicianSettlement[]> {
  return apiFetch(SETTLEMENTS_ROUTE, { token });
}

export function getSettlement(token: string, id: string): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}`, { token });
}

export function prepareSettlements(
  token: string,
  body: PrepareSettlementsRequest = {},
): Promise<PrepareSettlementsResult> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/prepare`, { method: "POST", token, body });
}

export function markSettlementPayable(
  token: string,
  id: string,
  body: MarkSettlementPayableRequest = {},
): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}/payable`, {
    method: "POST",
    token,
    body,
  });
}

export function addSettlementAdjustment(
  token: string,
  id: string,
  body: AddSettlementAdjustmentRequest,
): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}/adjustments`, {
    method: "POST",
    token,
    body,
  });
}

export function listAdminTechnicians(token: string): Promise<AdminTechnicianOption[]> {
  return apiFetch("/api/v1/admin/staff/technicians", { token });
}

export function approveSettlement(token: string, id: string): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}/approve`, {
    method: "POST",
    token,
  });
}

export function rejectSettlement(
  token: string,
  id: string,
  body: RejectSettlementRequest,
): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}/reject`, {
    method: "POST",
    token,
    body,
  });
}

export function recordSettlementPayment(
  token: string,
  id: string,
  body: RecordSettlementPaymentRequest,
): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}/payment`, {
    method: "POST",
    token,
    body,
  });
}

export function reconcileSettlement(
  token: string,
  id: string,
  body: ReconcileSettlementRequest,
): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}/reconcile`, {
    method: "POST",
    token,
    body,
  });
}

export function cancelSettlement(
  token: string,
  id: string,
  body: RejectSettlementRequest,
): Promise<TechnicianSettlement> {
  return apiFetch(`${SETTLEMENTS_ROUTE}/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    token,
    body,
  });
}
