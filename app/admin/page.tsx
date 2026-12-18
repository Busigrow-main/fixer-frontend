"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";
import { formatIstRange, istDateKey } from "@/app/lib/admin-schedule";
import "./dashboard.css";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

type NamedRef = { name?: string; title?: string } | string | null;
interface RecentItem {
  _id?: string;
  id?: string;
  status?: string;
  createdAt?: string;
  contactPhone?: string;
  serviceId?: NamedRef;
  applianceItem?: { name?: string; title?: string };
  userId?: { fullName?: string; phone?: string };
  contactData?: { name?: string };
}

interface RevenueBucket {
  collections: number;
  customerTotal: number;
  taxAmount?: number;
  customerTotalExTax?: number;
  fixxerNet: number;
  technicianNet: number;
}

interface DashboardStats {
  users: { total: number };
  bookings: {
    total: number;
    byStatus: Record<string, number>;
    needsAdminAssignment?: number;
    overdueOps?: number;
    recent?: RecentItem[];
  };
  spareParts: { total: number };
  orders: {
    total: number;
    byStatus: Record<string, number>;
    recentAppliance?: RecentItem[];
  };
  revenue?: {
    daily: RevenueBucket;
    weekly: RevenueBucket;
    monthly: RevenueBucket;
    recent: Array<{
      bookingId: string;
      collectedAt: string;
      customerTotal: number;
      taxAmount?: number;
      customerTotalExTax?: number;
      fixxerNet: number;
      technicianNet: number;
      paymentMethod?: string;
    }>;
  };
}

interface OpsRow {
  bookingId: string;
  reason: string;
  nextAction: string;
  ownerName?: string | null;
  ageLabel: string;
  contactPhone?: string;
  status?: string;
}

interface ScheduleJob {
  _id: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  opsPartsWait?: boolean;
  overflow?: boolean;
  serviceId?: { name?: string } | string | null;
}

interface DaySchedule {
  technicians: Array<{
    _id: string;
    name: string;
    availabilityStatus?: string;
    bookings: ScheduleJob[];
  }>;
  unassigned: unknown[];
  needsTime: unknown[];
  overflowCount: number;
}

interface FollowUp {
  _id: string;
  dueDate?: string;
  feedbackId?: {
    rating?: number;
    comment?: string;
    userId?: { fullName?: string; phone?: string };
  };
  bookingId?: { _id?: string; serviceId?: unknown };
  ownerId?: { fullName?: string; phone?: string };
}

interface BookingSearchResult {
  _id: string;
  status?: string;
  createdAt?: string;
  contactPhone?: string;
  productDetails?: { serialNumber?: string };
  jobDetails?: { invoiceNumber?: string };
  userId?: { fullName?: string; phone?: string };
  serviceId?: { name?: string };
}

const OPS_REASON_LABEL: Record<string, string> = {
  UNASSIGNED: "Unassigned",
  OVERDUE_VISIT: "Overdue visit",
  PARTS_WAIT: "Parts wait",
  ACCEPTED_NOT_STARTED: "Not started",
  OVERDUE_REVIEW: "Review due",
};

const JOB_STATUS_LABEL: Record<string, string> = {
  ASSIGNED: "Scheduled",
  EN_ROUTE: "On the way",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  PAYMENT_COLLECTED: "Paid",
  RESCHEDULED: "Rescheduled",
};

// Order + colour of the status-mix bar; anything unknown falls into "other".
const STATUS_TONE: Record<string, string> = {
  PENDING: "var(--dash-gold)",
  CONFIRMED: "var(--admin-info)",
  PROCESSING: "var(--admin-info)",
  ASSIGNED: "var(--admin-info)",
  DISPATCHED: "var(--admin-info)",
  EN_ROUTE: "var(--dash-gold)",
  IN_PROGRESS: "var(--dash-gold)",
  RESCHEDULED: "var(--admin-text-muted)",
  COMPLETED: "var(--admin-success)",
  PAYMENT_COLLECTED: "var(--admin-success)",
  DELIVERED: "var(--admin-success)",
  CANCELLED: "var(--admin-error)",
  RETURNED: "var(--admin-error)",
};

const DATE_PRESETS = [
  ["all", "All time"],
  ["last-week", "Last 7 days"],
  ["last-month", "Last month"],
  ["custom", "Custom"],
] as const;

const PAGE_SIZE = 8;

function inr(n?: number) {
  return `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function count(n?: number) {
  return Number(n || 0).toLocaleString("en-IN");
}

function humanStatus(status?: string) {
  const s = String(status || "PENDING")
    .replace(/_/g, " ")
    .toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function badgeClass(status?: string) {
  return `admin-badge admin-badge-${String(status || "PENDING").toLowerCase()}`;
}

function shortDate(value?: string, withYear = false) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    hour: "numeric",
    minute: "2-digit",
  });
}

function shortId(id: string, n = 6) {
  return `#${id.slice(-n).toUpperCase()}`;
}

function serviceName(service: unknown, fallback = "Service booking"): string {
  return (typeof service === "object" && (service as { name?: string } | null)?.name) || fallback;
}

async function getJson<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data as T;
}

function Icon({ name }: { name: string }) {
  return (
    <span className="material-symbols-outlined" aria-hidden="true">
      {name}
    </span>
  );
}

function PanelHead({
  title,
  meta,
  href,
  linkLabel = "Open",
}: {
  title: string;
  meta?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <header className="dash-panel-head">
      <h2>{title}</h2>
      {meta && <span className="dash-panel-meta">{meta}</span>}
      {href && (
        <Link href={href} className="dash-panel-link">
          {linkLabel}
          <Icon name="arrow_forward" />
        </Link>
      )}
    </header>
  );
}

function StatusMix({
  title,
  data,
  total,
}: {
  title: string;
  data: Record<string, number>;
  total: number;
}) {
  const entries = Object.entries(data || {})
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const sum = entries.reduce((acc, [, n]) => acc + n, 0) || 1;
  return (
    <div className={`dash-mix${entries.length === 0 ? " is-empty" : ""}`}>
      <div className="dash-mix-head">
        <h3>{title}</h3>
        <span className="dash-num">{count(total)} total</span>
      </div>
      {entries.length === 0 ? (
        <p className="dash-empty-line">Nothing recorded yet.</p>
      ) : (
        <>
          <div className="dash-mix-bar" role="img" aria-label={`${title} by status`}>
            {entries.map(([status, n]) => (
              <span
                key={status}
                style={{
                  width: `${(n / sum) * 100}%`,
                  background: STATUS_TONE[status] || "var(--admin-text-muted)",
                }}
              />
            ))}
          </div>
          <ul className="dash-mix-legend">
            {entries.map(([status, n]) => (
              <li key={status}>
                <i style={{ background: STATUS_TONE[status] || "var(--admin-text-muted)" }} />
                {humanStatus(status)}
                <strong className="dash-num">{count(n)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [ops, setOps] = useState<{ data: OpsRow[]; total: number } | null>(null);
  const [schedule, setSchedule] = useState<DaySchedule | null>(null);
  const [followUps, setFollowUps] = useState<{ data: FollowUp[]; total: number } | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [bookingResults, setBookingResults] = useState<BookingSearchResult[]>([]);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingDatePreset, setBookingDatePreset] = useState("all");
  const [bookingFromDate, setBookingFromDate] = useState("");
  const [bookingToDate, setBookingToDate] = useState("");
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);

  const today = istDateKey();

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    // Each source fails on its own so one broken queue never blanks the whole page.
    Promise.allSettled([
      getJson<DashboardStats>("/admin/dashboard", token),
      getJson<{ data: OpsRow[]; total: number }>("/admin/ops/overdue", token),
      getJson<DaySchedule>(`/admin/schedule?date=${today}`, token),
      getJson<{ data: FollowUp[]; total: number }>(
        "/admin/feedback-follow-ups?status=OPEN&limit=5",
        token,
      ),
    ]).then(([s, o, sc, f]) => {
      if (cancelled) return;
      const errors: string[] = [];
      if (s.status === "fulfilled") setStats(s.value);
      else errors.push("overview");
      if (o.status === "fulfilled") setOps(o.value);
      else errors.push("ops queue");
      if (sc.status === "fulfilled") setSchedule(sc.value);
      else errors.push("schedule");
      if (f.status === "fulfilled") setFollowUps(f.value);
      else errors.push("recovery queue");
      setFailed(errors);
      setLoadedAt(new Date());
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [token, today, reloadKey]);

  const bookingDateRange = useMemo(() => {
    if (bookingDatePreset === "custom") return { fromDate: bookingFromDate, toDate: bookingToDate };
    if (bookingDatePreset === "all") return { fromDate: "", toDate: "" };
    const from = new Date();
    if (bookingDatePreset === "last-week") from.setDate(from.getDate() - 7);
    else from.setMonth(from.getMonth() - 1);
    return {
      fromDate: from.toISOString().slice(0, 10),
      toDate: new Date().toISOString().slice(0, 10),
    };
  }, [bookingDatePreset, bookingFromDate, bookingToDate]);

  useEffect(() => {
    if (!token) return;
    const timer = window.setTimeout(async () => {
      setBookingLoading(true);
      try {
        const params = new URLSearchParams({ page: String(bookingPage), limit: String(PAGE_SIZE) });
        if (bookingSearch.trim()) params.set("search", bookingSearch.trim());
        if (bookingDateRange.fromDate) params.set("fromDate", bookingDateRange.fromDate);
        if (bookingDateRange.toDate) params.set("toDate", bookingDateRange.toDate);
        const data = await getJson<{ data: BookingSearchResult[]; total: number }>(
          `/admin/bookings?${params.toString()}`,
          token,
        );
        setBookingResults(Array.isArray(data.data) ? data.data : []);
        setBookingTotal(Number(data.total) || 0);
      } catch (error) {
        console.error("Failed to search bookings:", error);
        setBookingResults([]);
        setBookingTotal(0);
      } finally {
        setBookingLoading(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [token, bookingPage, bookingSearch, bookingDateRange]);

  const bookingTotalPages = Math.max(1, Math.ceil(bookingTotal / PAGE_SIZE));
  const filtersActive = bookingSearch !== "" || bookingDatePreset !== "all";

  const clearBookingFilters = () => {
    setBookingSearch("");
    setBookingDatePreset("all");
    setBookingFromDate("");
    setBookingToDate("");
    setBookingPage(1);
  };

  const dateLabel = new Date().toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  if (loading && !stats) {
    return (
      <div className="dash" aria-busy="true">
        <div className="dash-skeleton dash-skeleton-title" />
        <div className="dash-skeleton dash-skeleton-strip" />
        <div className="dash-grid-2">
          <div className="dash-skeleton dash-skeleton-panel" />
          <div className="dash-skeleton dash-skeleton-panel" />
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="dash">
        <div className="dash-panel dash-error">
          <Icon name="cloud_off" />
          <div>
            <h2>The dashboard couldn&apos;t load</h2>
            <p>The API didn&apos;t answer. Check your connection, then try again.</p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => {
              setLoading(true);
              setReloadKey((k) => k + 1);
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const unassignedCount = stats.bookings?.needsAdminAssignment ?? 0;
  const opsTotal = ops?.total ?? stats.bookings?.overdueOps ?? 0;
  const recoveryTotal = followUps?.total ?? 0;
  const needsTimeCount = schedule?.needsTime?.length ?? 0;

  const opsByReason = (ops?.data || []).reduce<Record<string, number>>((acc, row) => {
    acc[row.reason] = (acc[row.reason] || 0) + 1;
    return acc;
  }, {});
  const opsBreakdown = Object.entries(opsByReason)
    .map(([reason, n]) => `${n} ${(OPS_REASON_LABEL[reason] || reason).toLowerCase()}`)
    .join(" · ");

  const actions = [
    {
      key: "unassigned",
      label: "Waiting for a technician",
      value: unassignedCount,
      hint: unassignedCount
        ? "Assign before the customer chases"
        : "Every booking has a technician",
      href: "/admin/bookings?status=NEEDS_ASSIGNMENT",
      icon: "person_search",
      tone: "red",
    },
    {
      key: "ops",
      label: "Pending & overdue",
      value: opsTotal,
      hint: opsTotal ? opsBreakdown || "Open the ops queue" : "Nothing overdue",
      href: "/admin/ops",
      icon: "pending_actions",
      tone: "gold",
    },
    {
      key: "recovery",
      label: "Unhappy customers",
      value: recoveryTotal,
      hint: recoveryTotal ? "Open recovery follow-ups" : "No open follow-ups",
      href: "/admin/feedback",
      icon: "sentiment_dissatisfied",
      tone: "red",
      unknown: !followUps,
    },
    {
      key: "needs-time",
      label: "Staff jobs without a time",
      value: needsTimeCount,
      hint: needsTimeCount ? "Give them a slot on the board" : "All staff jobs are slotted",
      href: "/admin/schedule",
      icon: "event_busy",
      tone: "gold",
      unknown: !schedule,
    },
  ];
  const actionTotal = actions.reduce((acc, a) => acc + (a.unknown ? 0 : a.value), 0);

  const techs = (schedule?.technicians || []).filter((t) => t.bookings.length > 0);
  const idleTechs = (schedule?.technicians || []).length - techs.length;
  const todayJobs = techs.reduce((acc, t) => acc + t.bookings.length, 0);
  const todayUnassigned = schedule?.unassigned?.length ?? 0;

  const recentBookings = [...(stats.bookings.recent || [])]
    .sort(
      (a, b) =>
        new Date(String(b.createdAt || 0)).getTime() - new Date(String(a.createdAt || 0)).getTime(),
    )
    .slice(0, 6);
  const recentAppliance = [...(stats.orders.recentAppliance || [])]
    .sort(
      (a, b) =>
        new Date(String(b.createdAt || 0)).getTime() - new Date(String(a.createdAt || 0)).getTime(),
    )
    .slice(0, 6);

  const revenue = stats.revenue;
  const revenuePeriods = revenue
    ? ([
        ["Today", revenue.daily],
        ["This week", revenue.weekly],
        ["This month", revenue.monthly],
      ] as const)
    : [];

  // Empty panels collapse to a one-line strip and move after their full neighbour.
  const empty = {
    ops: !ops || ops.data.length === 0,
    board: !schedule || techs.length === 0,
    recovery: !followUps || followUps.data.length === 0,
    earnings: !revenue || (!revenue.monthly?.collections && !revenue.recent?.length),
    bookings: recentBookings.length === 0,
    appliance: recentAppliance.length === 0,
  };
  const panel = (isEmpty: boolean) => `dash-panel${isEmpty ? " is-empty" : ""}`;

  return (
    <div className="dash">
      <section className="dash-top">
        <div>
          <h1>{dateLabel}</h1>
          <p>
            {actionTotal === 0
              ? "Nothing is waiting on you right now."
              : `${count(actionTotal)} ${actionTotal === 1 ? "thing needs" : "things need"} action.`}{" "}
            {schedule &&
              `${count(todayJobs)} staff ${todayJobs === 1 ? "job" : "jobs"} on today's board.`}
          </p>
        </div>
        <div className="dash-top-tools">
          {loadedAt && (
            <span className="dash-updated">
              Updated {loadedAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
            </span>
          )}
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            onClick={() => {
              setLoading(true);
              setReloadKey((k) => k + 1);
            }}
            disabled={loading}
          >
            <Icon name="refresh" />
            {loading ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </section>

      {failed.length > 0 && (
        <p className="dash-warning" role="status">
          <Icon name="warning" />
          Couldn&apos;t load the {failed.join(", ")}. The rest of the page is current.
        </p>
      )}

      <section className="dash-actions" aria-label="Needs action">
        {actions.map((a) => (
          <Link
            key={a.key}
            href={a.href}
            className={`dash-action ${!a.unknown && a.value > 0 ? `is-hot tone-${a.tone}` : "is-clear"}`}
          >
            <span className="dash-action-icon">
              <Icon name={a.unknown ? "help" : a.value > 0 ? a.icon : "check"} />
            </span>
            <span className="dash-action-value dash-num">{a.unknown ? "—" : count(a.value)}</span>
            <span className="dash-action-label">{a.label}</span>
            <span className="dash-action-hint">{a.unknown ? "Couldn't load" : a.hint}</span>
          </Link>
        ))}
      </section>

      <div className="dash-grid-main">
        <section className={panel(empty.ops)}>
          <PanelHead
            title="Ops queue"
            meta={ops ? `${count(ops.total)} open, oldest first` : undefined}
            href="/admin/ops"
            linkLabel="Full queue"
          />
          {!ops ? (
            <p className="dash-empty-line">The ops queue didn&apos;t load.</p>
          ) : ops.data.length === 0 ? (
            <div className="dash-empty">
              <Icon name="task_alt" />
              <div>
                <strong>Queue is clear</strong>
                <span>Unassigned, stalled, parts-wait and overdue review jobs show up here.</span>
              </div>
            </div>
          ) : (
            <ul className="dash-list">
              {ops.data.slice(0, 7).map((row) => (
                <li key={`${row.bookingId}-${row.reason}`}>
                  <Link href={`/admin/bookings/${row.bookingId}`} className="dash-row">
                    <span className={`dash-reason reason-${row.reason.toLowerCase()}`}>
                      {OPS_REASON_LABEL[row.reason] || humanStatus(row.reason)}
                    </span>
                    <span className="dash-row-main">
                      <strong>{row.nextAction}</strong>
                      <span>
                        {shortId(row.bookingId)}
                        {row.contactPhone ? ` · ${row.contactPhone}` : ""}
                        {row.ownerName ? ` · ${row.ownerName}` : ""}
                      </span>
                    </span>
                    <span className="dash-age dash-num" title="Time pending">
                      {row.ageLabel}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={panel(empty.board)}>
          <PanelHead
            title="Today's board"
            meta={
              schedule
                ? `${count(todayJobs)} ${todayJobs === 1 ? "job" : "jobs"} · ${count(todayUnassigned)} unassigned`
                : undefined
            }
            href="/admin/schedule"
            linkLabel="Schedule"
          />
          {!schedule ? (
            <p className="dash-empty-line">The schedule didn&apos;t load.</p>
          ) : techs.length === 0 ? (
            <div className="dash-empty">
              <Icon name="calendar_add_on" />
              <div>
                <strong>No staff jobs slotted today</strong>
                <span>
                  {todayUnassigned > 0
                    ? `${count(todayUnassigned)} unassigned ${todayUnassigned === 1 ? "booking is" : "bookings are"} waiting on the board.`
                    : "Assign a Fixxer-staff technician with a time to fill the day."}
                </span>
              </div>
            </div>
          ) : (
            <div className="dash-board">
              {techs.map((tech) => (
                <div key={tech._id} className="dash-tech">
                  <div className="dash-tech-name">
                    <strong>{tech.name}</strong>
                    <span className="dash-num">
                      {tech.bookings.length} {tech.bookings.length === 1 ? "job" : "jobs"}
                    </span>
                  </div>
                  <ul>
                    {tech.bookings.map((job) => (
                      <li key={job._id}>
                        <Link
                          href={`/admin/bookings/${job._id}`}
                          className={`dash-job status-${job.status.toLowerCase()}${job.opsPartsWait ? " is-parts-wait" : ""}`}
                        >
                          <span className="dash-job-time dash-num">
                            {formatIstRange(job.scheduledStart, job.scheduledEnd)}
                          </span>
                          <span className="dash-job-name">{serviceName(job.serviceId)}</span>
                          <span className="dash-job-status">
                            {job.opsPartsWait
                              ? "Parts wait"
                              : job.overflow
                                ? "Past 9 PM"
                                : JOB_STATUS_LABEL[job.status] || humanStatus(job.status)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {idleTechs > 0 && (
                <p className="dash-board-foot">
                  {idleTechs} staff {idleTechs === 1 ? "technician has" : "technicians have"}{" "}
                  nothing slotted.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="dash-grid-2">
        <section className={panel(empty.recovery)}>
          <PanelHead
            title="Recovery queue"
            meta={followUps ? `${count(followUps.total)} open` : undefined}
            href="/admin/feedback"
            linkLabel="Feedback"
          />
          {!followUps ? (
            <p className="dash-empty-line">The recovery queue didn&apos;t load.</p>
          ) : followUps.data.length === 0 ? (
            <div className="dash-empty">
              <Icon name="sentiment_satisfied" />
              <div>
                <strong>No unhappy customers waiting</strong>
                <span>Ratings of 2 or below and unresolved jobs land here for a call back.</span>
              </div>
            </div>
          ) : (
            <ul className="dash-list">
              {followUps.data.map((f) => {
                const user = f.feedbackId?.userId;
                const overdue =
                  f.dueDate && loadedAt && new Date(f.dueDate).getTime() < loadedAt.getTime();
                return (
                  <li key={f._id}>
                    <Link href="/admin/feedback" className="dash-row">
                      <span
                        className="dash-rating dash-num"
                        aria-label={`Rated ${f.feedbackId?.rating ?? "?"} of 5`}
                      >
                        {f.feedbackId?.rating ?? "?"}
                        <Icon name="star" />
                      </span>
                      <span className="dash-row-main">
                        <strong>{user?.fullName || user?.phone || "Customer"}</strong>
                        <span className="dash-clamp">
                          {f.feedbackId?.comment || "No comment left"}
                        </span>
                      </span>
                      <span className={`dash-age dash-num${overdue ? " is-late" : ""}`}>
                        {f.dueDate
                          ? `${overdue ? "Late · " : "Due "}${shortDate(f.dueDate)}`
                          : "No due date"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={panel(empty.earnings)}>
          <PanelHead title="Service earnings" meta="Fixxer share after technician payout" />
          {empty.earnings || !revenue ? (
            <p className="dash-empty-line">
              {revenue ? "No collections this month yet." : "Earnings aren't available."}
            </p>
          ) : (
            <>
              <dl className="dash-money">
                {revenuePeriods.map(([label, bucket]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd className="dash-money-main dash-num">{inr(bucket.fixxerNet)}</dd>
                    <dd className="dash-money-sub dash-num">
                      {bucket.collections} {bucket.collections === 1 ? "job" : "jobs"} ·{" "}
                      {inr(bucket.customerTotal)} collected with GST
                    </dd>
                    <dd className="dash-money-sub dash-num">
                      {inr(bucket.customerTotalExTax ?? bucket.customerTotal)} without GST ·{" "}
                      {inr(bucket.taxAmount ?? 0)} GST
                    </dd>
                  </div>
                ))}
              </dl>
              {revenue.recent?.length > 0 && (
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <caption>Latest collections</caption>
                    <thead>
                      <tr>
                        <th scope="col">Job</th>
                        <th scope="col">When</th>
                        <th scope="col" className="num">
                          Paid (with GST)
                        </th>
                        <th scope="col" className="num">
                          Without GST
                        </th>
                        <th scope="col" className="num">
                          Fixxer
                        </th>
                        <th scope="col" className="num">
                          Tech
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {revenue.recent.slice(0, 5).map((row) => (
                        <tr key={row.bookingId}>
                          <td>
                            <Link href={`/admin/bookings/${row.bookingId}`}>
                              {shortId(row.bookingId)}
                            </Link>
                          </td>
                          <td className="muted">{shortDate(row.collectedAt)}</td>
                          <td className="num">{inr(row.customerTotal)}</td>
                          <td className="num">
                            {inr(row.customerTotalExTax ?? row.customerTotal)}
                          </td>
                          <td className="num strong">{inr(row.fixxerNet)}</td>
                          <td className="num">{inr(row.technicianNet)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <div className="dash-grid-2">
        <section className={panel(empty.bookings)}>
          <PanelHead title="Latest bookings" href="/admin/bookings" linkLabel="All bookings" />
          {recentBookings.length === 0 ? (
            <p className="dash-empty-line">No bookings yet.</p>
          ) : (
            <ul className="dash-list">
              {recentBookings.map((b) => {
                const id = String(b._id || b.id || "");
                return (
                  <li key={id}>
                    <Link href={`/admin/bookings/${id}`} className="dash-row">
                      <span className="dash-row-main">
                        <strong>{serviceName(b.serviceId)}</strong>
                        <span>
                          {b.userId?.fullName || b.userId?.phone || b.contactPhone || "Customer"} ·{" "}
                          {shortDate(b.createdAt)}
                        </span>
                      </span>
                      <span className={badgeClass(b.status)}>{humanStatus(b.status)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={panel(empty.appliance)}>
          <PanelHead
            title="Appliance enquiries"
            href="/admin/appliance-orders"
            linkLabel="All enquiries"
          />
          {recentAppliance.length === 0 ? (
            <p className="dash-empty-line">No appliance enquiries yet.</p>
          ) : (
            <ul className="dash-list">
              {recentAppliance.map((o) => {
                const id = String(o._id || o.id || "");
                return (
                  <li key={id}>
                    <Link href={`/admin/appliance-orders/${id}`} className="dash-row">
                      <span className="dash-row-main">
                        <strong>
                          {o.applianceItem?.name || o.applianceItem?.title || "Appliance enquiry"}
                        </strong>
                        <span>
                          {o.userId?.fullName || o.contactData?.name || "Customer"} ·{" "}
                          {shortDate(o.createdAt)}
                        </span>
                      </span>
                      <span className={badgeClass(o.status)}>{humanStatus(o.status)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="dash-panel" aria-labelledby="dash-lookup-title">
        <header className="dash-panel-head">
          <h2 id="dash-lookup-title">Find a booking</h2>
          <span className="dash-panel-meta">
            {bookingLoading
              ? "Searching…"
              : `${count(bookingTotal)} ${bookingTotal === 1 ? "match" : "matches"}`}
          </span>
        </header>
        <div className="dash-lookup">
          <label className="dash-search">
            <Icon name="search" />
            <input
              type="search"
              value={bookingSearch}
              onChange={(e) => {
                setBookingSearch(e.target.value);
                setBookingPage(1);
              }}
              placeholder="Phone, booking or invoice number, serial number"
              aria-label="Search bookings"
            />
          </label>
          <div className="dash-chips" role="group" aria-label="Booking date range">
            {DATE_PRESETS.map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={`dash-chip${bookingDatePreset === value ? " is-active" : ""}`}
                aria-pressed={bookingDatePreset === value}
                onClick={() => {
                  setBookingDatePreset(value);
                  setBookingPage(1);
                }}
              >
                {label}
              </button>
            ))}
            {filtersActive && (
              <button
                type="button"
                className="dash-chip dash-chip-clear"
                onClick={clearBookingFilters}
              >
                Clear
              </button>
            )}
          </div>
          {bookingDatePreset === "custom" && (
            <div className="dash-dates">
              <label>
                From
                <input
                  type="date"
                  className="admin-input"
                  value={bookingFromDate}
                  onChange={(e) => {
                    setBookingFromDate(e.target.value);
                    setBookingPage(1);
                  }}
                />
              </label>
              <label>
                To
                <input
                  type="date"
                  className="admin-input"
                  value={bookingToDate}
                  min={bookingFromDate || undefined}
                  onChange={(e) => {
                    setBookingToDate(e.target.value);
                    setBookingPage(1);
                  }}
                />
              </label>
            </div>
          )}
        </div>

        {bookingLoading && bookingResults.length === 0 ? (
          <div className="dash-skeleton dash-skeleton-rows" />
        ) : bookingResults.length === 0 ? (
          <div className="dash-empty">
            <Icon name="search_off" />
            <div>
              <strong>No bookings match</strong>
              <span>Try another number or widen the date range.</span>
            </div>
          </div>
        ) : (
          <div className={`dash-table-wrap${bookingLoading ? " is-stale" : ""}`}>
            <table className="dash-table dash-results">
              <thead>
                <tr>
                  <th scope="col">Booking</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Service</th>
                  <th scope="col">Serial</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                </tr>
              </thead>
              <tbody>
                {bookingResults.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <Link href={`/admin/bookings/${b._id}`} className="strong">
                        {shortId(b._id, 8)}
                      </Link>
                      {b.jobDetails?.invoiceNumber && (
                        <span className="sub">{b.jobDetails.invoiceNumber}</span>
                      )}
                    </td>
                    <td>
                      {b.userId?.fullName || "Customer"}
                      <span className="sub dash-num">
                        {b.userId?.phone || b.contactPhone || "No number"}
                      </span>
                    </td>
                    <td>{serviceName(b.serviceId)}</td>
                    <td className="muted dash-num">{b.productDetails?.serialNumber || "—"}</td>
                    <td>
                      <span className={badgeClass(b.status)}>{humanStatus(b.status)}</span>
                    </td>
                    <td className="muted">{shortDate(b.createdAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {bookingTotalPages > 1 && (
          <div className="dash-pager">
            <span className="dash-num">
              Page {bookingPage} of {bookingTotalPages}
            </span>
            <div>
              <button
                type="button"
                className="dash-icon-btn"
                disabled={bookingPage === 1 || bookingLoading}
                onClick={() => setBookingPage((p) => p - 1)}
                aria-label="Previous page"
              >
                <Icon name="chevron_left" />
              </button>
              <button
                type="button"
                className="dash-icon-btn"
                disabled={bookingPage === bookingTotalPages || bookingLoading}
                onClick={() => setBookingPage((p) => p + 1)}
                aria-label="Next page"
              >
                <Icon name="chevron_right" />
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="dash-panel">
        <PanelHead title="Business at a glance" />
        <div className="dash-grid-2 dash-mixes">
          <StatusMix
            title="Service bookings"
            data={stats.bookings.byStatus}
            total={stats.bookings.total}
          />
          <StatusMix title="Part orders" data={stats.orders.byStatus} total={stats.orders.total} />
        </div>
        <dl className="dash-facts">
          <div>
            <dt>Registered users</dt>
            <dd className="dash-num">{count(stats.users?.total)}</dd>
          </div>
          <div>
            <dt>Spare parts listed</dt>
            <dd className="dash-num">{count(stats.spareParts?.total)}</dd>
          </div>
          <div>
            <dt>Completed jobs</dt>
            <dd className="dash-num">{count(stats.bookings.byStatus?.COMPLETED)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
