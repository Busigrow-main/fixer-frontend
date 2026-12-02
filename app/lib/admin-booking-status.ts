const STATUSES = ["PENDING", "CONFIRMED", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "RESCHEDULED", "CANCELLED"];

// Mirror of backend BOOKING_STATUS_TRANSITIONS (fixer-backend technician-engine.ts) — keep in sync.
const STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "ASSIGNED", "RESCHEDULED"],
  CONFIRMED: ["PENDING", "ASSIGNED", "RESCHEDULED"],
  ASSIGNED: ["PENDING", "CONFIRMED", "EN_ROUTE", "IN_PROGRESS", "RESCHEDULED"],
  EN_ROUTE: ["PENDING", "CONFIRMED", "IN_PROGRESS", "RESCHEDULED"],
  IN_PROGRESS: ["PENDING", "CONFIRMED", "COMPLETED", "RESCHEDULED"],
  RESCHEDULED: ["PENDING", "CONFIRMED", "ASSIGNED", "IN_PROGRESS"],
  COMPLETED: ["PAYMENT_COLLECTED"],
  PAYMENT_COLLECTED: [],
  CANCELLED: [],
};

/** Status dropdown on the admin booking page: current status first, then only moves the API accepts.
 *  Cancel has its own API path and is allowed from any status except CANCELLED. */
export function statusOptions(current: string): string[] {
  const allowed = STATUS_TRANSITIONS[current];
  if (!allowed) return STATUSES;
  const options = STATUSES.filter(
    (s) => s !== current && (allowed.includes(s) || (s === "CANCELLED" && current !== "CANCELLED")),
  );
  return [current, ...options];
}
