/** Shared helpers for the ERP admin screens. */

export type StaffRole =
  "SUPPORT" | "DISPATCH" | "STORES" | "FINANCE" | "SUPERVISOR" | "BRANCH_OWNER";

export const STAFF_ROLES: { value: StaffRole; label: string; does: string }[] = [
  { value: "SUPPORT", label: "Support", does: "Promises, customer calls, feedback recovery" },
  { value: "DISPATCH", label: "Dispatch", does: "Schedule, assign, arrival" },
  { value: "STORES", label: "Stores", does: "Part requests, stock, purchase orders" },
  { value: "FINANCE", label: "Finance", does: "Payments, cash, bank, pay, approvals" },
  { value: "SUPERVISOR", label: "Supervisor", does: "Attendance, hours, quality review" },
  { value: "BRANCH_OWNER", label: "Branch owner", does: "Reads the branch, signs the day off" },
];
const EVERYONE = STAFF_ROLES.map((role) => role.value);

/** Mirrors the API's role checks. A page not listed is for admins only. */
const PAGE_ROLES: Record<string, StaffRole[]> = {
  "/admin/erp": EVERYONE,
  "/admin/bookings": EVERYONE,
  "/admin/account": EVERYONE,
  "/admin/schedule": ["DISPATCH"],
  "/admin/ops": ["DISPATCH", "STORES", "SUPPORT"],
  "/admin/feedback": ["SUPPORT"],
  "/admin/part-requests": ["STORES"],
  "/admin/people": ["SUPERVISOR", "BRANCH_OWNER", "DISPATCH"],
  "/admin/money": ["FINANCE", "BRANCH_OWNER"],
  "/admin/pay": ["FINANCE"],
  "/admin/settlements": ["FINANCE", "BRANCH_OWNER"],
  "/admin/stock": ["STORES", "FINANCE"],
  "/admin/reports": ["FINANCE", "BRANCH_OWNER", "SUPERVISOR"],
};

export type ErpUser = { role: string; staffRoles?: string[] } | null | undefined;

/** Admins can do everything; staff need one of the roles. */
export function hasRole(user: ErpUser, ...roles: StaffRole[]): boolean {
  if (user?.role === "ADMIN") return true;
  return user?.role === "STAFF" && roles.some((role) => user.staffRoles?.includes(role));
}

export function canOpen(user: ErpUser, path: string): boolean {
  if (user?.role === "ADMIN") return true;
  const page = Object.keys(PAGE_ROLES).find(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
  return !!page && hasRole(user, ...PAGE_ROLES[page]);
}

/** Staff get names only; the full list holds bank and ID details. */
export const technicianListPath = (user: ErpUser) =>
  user?.role === "STAFF" ? "/admin/staff/technicians" : "/admin/technicians";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

/** Money, stock and report amounts are stored in paise. */
export const fromPaise = (value?: number | null) => (value == null ? "—" : inr.format(value / 100));
/** Pay, earnings and settlements are stored in rupees. */
export const fromRupees = (value?: number | null) => (value == null ? "—" : inr.format(value));

export const when = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

/** 2026-12-21 or a moment → 21 Dec */
export const dayTime = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });

/** 9:11 am, and 9 am on the hour */
export const clock = (value?: string | null) =>
  value
    ? new Date(value)
        .toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "numeric",
          minute: "2-digit",
        })
        .replace(":00", "")
    : "—";

/** YYYY-MM-DD in India, whatever the computer's own time zone is. */
export const istDay = (at: Date | string = new Date()) =>
  new Date(at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function addDays(day: string, days: number): string {
  const at = new Date(`${day}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + days);
  return at.toISOString().slice(0, 10);
}

/** A day and an HH:MM typed on a form, as an exact moment in India. */
export const istMoment = (day: string, time: string) => `${day}T${time}:00+05:30`;

export const hours = (minutes?: number | null) =>
  minutes == null ? "—" : `${Math.floor(minutes / 60)}h ${Math.round(minutes % 60)}m`;

/** PARTIALLY_RECEIVED → Partially received */
export const words = (code?: string | null) =>
  code ? (code[0] + code.slice(1).toLowerCase()).replace(/_/g, " ") : "—";

/** UPI stays in capitals; CASH → Cash */
export const methodName = (code?: string | null) => (code === "UPI" ? "UPI" : words(code));

export const shortId = (id?: string | null) => (id ? `#${id.slice(-6).toUpperCase()}` : "—");

type Ref = string | { _id?: string; name?: string; fullName?: string } | null | undefined;
export const refName = (ref: Ref) =>
  ref && typeof ref === "object" ? ref.name || ref.fullName || "—" : "—";
export const refId = (ref: Ref) => (ref && typeof ref === "object" ? ref._id || "" : ref || "");

/** Split payments must add up to the bill exactly, so compare in paise. */
export function addsUp(amounts: (string | number)[], total: number): boolean {
  const paise = (value: string | number) => Math.round(Number(value) * 100);
  return (
    amounts.every((amount) => paise(amount) > 0) &&
    amounts.reduce<number>((sum, amount) => sum + paise(amount), 0) === paise(total)
  );
}
