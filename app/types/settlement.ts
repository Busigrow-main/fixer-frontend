import type { Identifier } from "./technician";

export type SettlementStatus =
  | "PREPARING"
  | "PREPARED"
  | "PREPARATION_FAILED"
  | "APPROVED"
  | "PAYABLE"
  | "REJECTED"
  | "PAID"
  | "RECONCILED"
  | "CANCELLED";
export type SettlementPaymentStatus = "NOT_INITIATED" | "PENDING" | "SUCCESS" | "FAILED";
export type SettlementReconciliationStatus = "PENDING" | "MATCHED" | "DISPUTED";

export interface SettlementAuditEntry {
  action: string;
  performedBy?: Identifier;
  performedAt: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export interface SettlementItem {
  _id?: Identifier;
  earningId: Identifier;
  technicianId: Identifier;
  bookingId?: Identifier;
  amount: number;
  earningType: string;
  description?: string;
  earnedAt?: string;
  customerPaymentMethod?: string;
  claimStatus: "CLAIMED" | "FINALIZED" | "RELEASED";
}

export interface TechnicianSettlement {
  _id: Identifier;
  technicianId: Identifier | { _id?: Identifier; name?: string; phone?: string };
  settlementDate: string;
  cutoffAt: string;
  totalEarnings: number;
  adjustments: number;
  adjustmentEntries?: SettlementAdjustment[];
  netPayable: number;
  currency: string;
  status: SettlementStatus;
  paymentStatus: SettlementPaymentStatus;
  reconciliationStatus: SettlementReconciliationStatus;
  approvedBy?: Identifier;
  approvedAt?: string;
  rejectedAt?: string;
  rejectedBy?: Identifier;
  rejectionReason?: string;
  paymentReference?: string;
  paymentMethod?: string;
  paymentInitiatedAt?: string;
  paidAt?: string;
  paymentFailureReason?: string;
  preparationFailureReason?: string;
  reconciledAt?: string;
  reconciledBy?: Identifier;
  reconciliationNotes?: string;
  auditTrail: SettlementAuditEntry[];
  items?: SettlementItem[];
  /** Every try at paying this settlement. Amounts are in paise. */
  payoutAttempts?: {
    _id: string;
    amount: number;
    status: "SUCCESS" | "FAILED";
    providerRef?: string;
    failureReason?: string;
    bankLineId?: string;
    createdAt: string;
  }[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PrepareSettlementsRequest {
  settlementDate?: string;
  cutoffAt?: string;
}
export interface PrepareSettlementsResult {
  settlementDate: string;
  windowStart: string;
  cutoffAt: string;
  candidateTechnicians: number;
  settlements: TechnicianSettlement[];
  errors: { technicianId: string; reason: string }[];
}
export interface SettlementAdjustment {
  _id?: string;
  idempotencyKey?: string;
  amount: number;
  reason: string;
  performedBy: Identifier;
  performedAt: string;
}
export interface AddSettlementAdjustmentRequest {
  amount: number;
  reason: string;
  idempotencyKey: string;
}
export interface MarkSettlementPayableRequest {
  notes?: string;
}
export interface RejectSettlementRequest {
  reason: string;
}
export interface RecordSettlementPaymentRequest {
  paymentReference?: string;
  paymentMethod?: string;
  successful: boolean;
  failureReason?: string;
}
export interface ReconcileSettlementRequest {
  status: SettlementReconciliationStatus;
  notes?: string;
}
