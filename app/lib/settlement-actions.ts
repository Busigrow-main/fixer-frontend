import type { TechnicianSettlement } from "@/app/types/settlement";

export type SettlementAction = "approve" | "reject" | "payable" | "adjustment" | "payment" | "reconcile" | "cancel";

/** Mirrors the backend's allowed state transitions and reconciliation preconditions. */
export function getSettlementActions(settlement: TechnicianSettlement): SettlementAction[] {
  const actions: SettlementAction[] = [];
  if (settlement.status === "PREPARED") actions.push("approve", "reject", "cancel");
  if (settlement.status === "APPROVED") actions.push("payable", "adjustment", "cancel");
  if (settlement.status === "PAYABLE") actions.push("payment", "adjustment", "cancel");
  if (["PAID", "RECONCILED"].includes(settlement.status) && settlement.paymentReference?.trim()) {
    actions.push("reconcile");
  }
  return actions;
}
