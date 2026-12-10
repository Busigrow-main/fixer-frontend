import type {
  SettlementPaymentStatus,
  SettlementReconciliationStatus,
  SettlementStatus,
  TechnicianSettlement,
} from "@/app/types/settlement";

export function settlementLabel(value: string): string {
  return value.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function settlementBadgeClass(status: SettlementStatus | SettlementPaymentStatus | SettlementReconciliationStatus): string {
  if (["PAID", "RECONCILED", "APPROVED", "MATCHED", "SUCCESS"].includes(status)) return "admin-badge-success";
  if (["PREPARED", "PREPARING", "PAYABLE", "PENDING", "NOT_INITIATED"].includes(status)) return "admin-badge-warning";
  if (["DISPUTED", "FAILED", "PREPARATION_FAILED", "REJECTED", "CANCELLED"].includes(status)) return "admin-badge-error";
  return "admin-badge-ghost";
}

export function technicianIdOf(settlement: TechnicianSettlement): string {
  return typeof settlement.technicianId === "string"
    ? settlement.technicianId
    : settlement.technicianId?._id || "";
}

export function technicianNameOf(
  settlement: TechnicianSettlement,
  names: Record<string, string>,
): string {
  if (typeof settlement.technicianId === "object" && settlement.technicianId?.name) {
    return settlement.technicianId.name;
  }
  const id = technicianIdOf(settlement);
  return names[id] || (id ? `Technician ${id.slice(-6)}` : "Unknown technician");
}

export function formatSettlementAmount(amount: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  } catch {
    return `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  }
}

export function formatSettlementDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
