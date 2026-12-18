"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { API_URL } from "@/app/config";

type NamedRef = { _id?: string; name?: string; fullName?: string; phone?: string };

type WorklistRow = {
  _id: string;
  status?: string;
  contactPhone?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  createdAt?: string;
  opsPendingReason?: string;
  technicianId?: NamedRef | string | null;
  serviceId?: NamedRef | string | null;
};

type ChangeEntry = {
  at?: string;
  field?: string;
  previous?: unknown;
  next?: unknown;
  reason?: string;
  actorRole?: string;
};

type CasePromise = {
  _id: string;
  type?: string;
  status?: string;
  description?: string;
  resolution?: string;
  createdAt?: string;
  ownerId?: NamedRef | string | null;
};

type Readiness = {
  activeJobs?: number;
  pendingPromises?: number;
  timestamp?: string;
};

type DailyClose = {
  date?: string;
  counts?: {
    stockNotReturned?: number;
    pendingPromises?: number;
    earningsNotInSettlement?: number;
  };
};

type ShadowPayRun = {
  date?: string;
  totals?: {
    technicians?: number;
    minutesWorked?: number;
    total?: number;
    earningCount?: number;
  };
  note?: string;
};

type CaseReadiness = {
  ready?: boolean;
  blockers?: string[];
  shortlist?: { technicianId: string; name?: string; why?: string[] }[];
};

function labelOf(ref?: NamedRef | string | null) {
  if (!ref) return "—";
  if (typeof ref === "string") return ref.slice(-6).toUpperCase();
  return ref.name || ref.fullName || ref.phone || "—";
}

function overdueLabel(row: WorklistRow, now = Date.now()) {
  const end = row.scheduledEnd ? new Date(row.scheduledEnd).getTime() : NaN;
  const start = row.scheduledStart ? new Date(row.scheduledStart).getTime() : NaN;
  const anchor = Number.isFinite(end) ? end : start;
  if (!Number.isFinite(anchor)) return "—";
  const ms = now - anchor;
  if (ms < 0) {
    const mins = Math.ceil(-ms / 60000);
    if (mins < 60) return `in ${mins}m`;
    return `in ${Math.ceil(mins / 60)}h`;
  }
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m overdue`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h overdue`;
  return `${Math.floor(hours / 24)}d overdue`;
}

function caseReason(row: WorklistRow) {
  if (row.opsPendingReason) return row.opsPendingReason;
  return row.status || "OPEN";
}

export default function AdminErpPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-card" style={{ padding: 32, textAlign: "center" }}>
          Loading ERP...
        </div>
      }
    >
      <AdminErpContent />
    </Suspense>
  );
}

function AdminErpContent() {
  const { token } = useAuth();
  const searchParams = useSearchParams();
  const bookingFromUrl = searchParams.get("bookingId") || "";

  const [rows, setRows] = useState<WorklistRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [dailyClose, setDailyClose] = useState<DailyClose | null>(null);
  const [payRun, setPayRun] = useState<ShadowPayRun | null>(null);
  const [selectedId, setSelectedId] = useState(bookingFromUrl);
  const [booking, setBooking] = useState<(WorklistRow & { changeHistory?: ChangeEntry[] }) | null>(
    null,
  );
  const [promises, setPromises] = useState<CasePromise[]>([]);
  const [caseReadiness, setCaseReadiness] = useState<CaseReadiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [caseLoading, setCaseLoading] = useState(false);
  const [message, setMessage] = useState("");

  const loadWorklist = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      const [listRes, readyRes, closeRes, payRes] = await Promise.all([
        fetch(`${API_URL}/erp/worklist?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/erp/readiness`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/erp/close`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/people/pay-run-shadow`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!listRes.ok) throw new Error("Could not load ERP worklist.");
      const list = await listRes.json();
      setRows(Array.isArray(list.data) ? list.data : []);
      setTotal(Number(list.pagination?.total) || 0);
      if (readyRes.ok) {
        setReadiness(await readyRes.json());
      }
      if (closeRes.ok) {
        setDailyClose(await closeRes.json());
      }
      if (payRes.ok) {
        setPayRun(await payRes.json());
      }
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load ERP worklist.");
    } finally {
      setLoading(false);
    }
  }, [token, page]);

  const loadCase = useCallback(
    async (bookingId: string) => {
      if (!token || !bookingId) return;
      setCaseLoading(true);
      setSelectedId(bookingId);
      try {
        const params = new URLSearchParams({ bookingId });
        const [timelineRes, promisesRes, readyRes] = await Promise.all([
          fetch(`${API_URL}/erp/case-timeline?${params}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/case-promises?${params}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/erp/readiness?${params}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (!timelineRes.ok) {
          const data = await timelineRes.json().catch(() => ({}));
          throw new Error(data.message || "Could not load case.");
        }
        const timeline = await timelineRes.json();
        setBooking(timeline.booking || null);
        if (promisesRes.ok) {
          const promiseData = await promisesRes.json();
          setPromises(
            Array.isArray(promiseData.data)
              ? promiseData.data
              : Array.isArray(promiseData)
                ? promiseData
                : Array.isArray(timeline.promises)
                  ? timeline.promises
                  : [],
          );
        } else {
          setPromises(Array.isArray(timeline.promises) ? timeline.promises : []);
        }
        if (readyRes.ok) {
          setCaseReadiness(await readyRes.json());
        } else {
          setCaseReadiness(null);
        }
        setMessage("");
      } catch (error) {
        setBooking(null);
        setPromises([]);
        setCaseReadiness(null);
        setMessage(error instanceof Error ? error.message : "Could not load case.");
      } finally {
        setCaseLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadWorklist());
  }, [loadWorklist]);

  useEffect(() => {
    if (!bookingFromUrl) return;
    void Promise.resolve().then(() => loadCase(bookingFromUrl));
  }, [bookingFromUrl, loadCase]);

  const history = Array.isArray(booking?.changeHistory) ? [...booking.changeHistory].reverse() : [];

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 24,
        }}
      >
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>ERP Cases</h2>
          <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 4 }}>
            Open jobs, promises, and change history for dispatch follow-through.
          </p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={loadWorklist}
          disabled={loading}
        >
          <span className="material-symbols-outlined">refresh</span>
          Refresh
        </button>
      </div>

      {message ? (
        <div className="admin-card" style={{ padding: 12, marginBottom: 16 }}>
          {message}
        </div>
      ) : null}

      <div className="admin-stats-grid" style={{ marginBottom: 24 }}>
        <div className="admin-card admin-metric-card">
          <div className="admin-metric-label">Worklist</div>
          <div className="admin-metric-value">{total}</div>
        </div>
        <div className="admin-card admin-metric-card">
          <div className="admin-metric-label">Active jobs</div>
          <div className="admin-metric-value">{readiness?.activeJobs ?? "—"}</div>
        </div>
        <div className="admin-card admin-metric-card">
          <div className="admin-metric-label">Pending promises</div>
          <div className="admin-metric-value">{readiness?.pendingPromises ?? "—"}</div>
        </div>
        <div className="admin-card admin-metric-card">
          <div className="admin-metric-label">
            Close stock open{dailyClose?.date ? ` (${dailyClose.date})` : ""}
          </div>
          <div className="admin-metric-value">{dailyClose?.counts?.stockNotReturned ?? "—"}</div>
        </div>
        <div className="admin-card admin-metric-card">
          <div className="admin-metric-label">Close unsettled earnings</div>
          <div className="admin-metric-value">
            {dailyClose?.counts?.earningsNotInSettlement ?? "—"}
          </div>
        </div>
        <div className="admin-card admin-metric-card">
          <div className="admin-metric-label">
            Shadow pay-run techs{payRun?.date ? ` (${payRun.date})` : ""}
          </div>
          <div className="admin-metric-value">{payRun?.totals?.technicians ?? "—"}</div>
          <div className="admin-metric-label" style={{ marginTop: 8 }}>
            {payRun?.totals?.minutesWorked != null
              ? `${payRun.totals.minutesWorked} min · ₹${((payRun.totals.total ?? 0) / 100).toFixed(
                  0,
                )} earnings`
              : "No timesheets or day earnings"}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="admin-card" style={{ padding: 32, textAlign: "center" }}>
          Loading worklist...
        </div>
      ) : rows.length === 0 ? (
        <div className="admin-card" style={{ padding: 32, textAlign: "center" }}>
          No open cases.
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Service</th>
                <th>Technician</th>
                <th>Reason</th>
                <th>Overdue</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row._id}
                  style={
                    selectedId === row._id
                      ? { background: "var(--admin-surface-2, #f6f6f6)" }
                      : undefined
                  }
                >
                  <td>
                    <Link href={`/admin/bookings/${row._id}`}>
                      #{row._id.slice(-6).toUpperCase()}
                    </Link>
                    <br />
                    <small>{row.contactPhone || "—"}</small>
                  </td>
                  <td>{labelOf(row.serviceId)}</td>
                  <td>{labelOf(row.technicianId)}</td>
                  <td>
                    <span className="admin-badge">{caseReason(row)}</span>
                  </td>
                  <td>{overdueLabel(row)}</td>
                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary admin-btn-sm"
                      onClick={() => loadCase(row._id)}
                    >
                      Open case
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 16,
        }}
      >
        <span style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>{total} open cases</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            disabled={page * 50 >= total}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {selectedId ? (
        <div className="admin-card" style={{ marginTop: 24, padding: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                Case #{selectedId.slice(-6).toUpperCase()}
              </h3>
              <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 4 }}>
                History, promises, and readiness for this booking.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link
                href={`/admin/bookings/${selectedId}`}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                Open booking
              </Link>
              <Link
                href={`/admin/schedule?booking=${selectedId}${
                  booking?.scheduledStart
                    ? `&date=${new Date(booking.scheduledStart).toISOString().slice(0, 10)}`
                    : ""
                }`}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                Open schedule
              </Link>
              <button
                type="button"
                className="admin-btn admin-btn-ghost admin-btn-sm"
                onClick={() => {
                  setSelectedId("");
                  setBooking(null);
                  setPromises([]);
                  setCaseReadiness(null);
                }}
              >
                Close
              </button>
            </div>
          </div>

          {caseLoading ? (
            <p>Loading case...</p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 16,
              }}
            >
              <section>
                <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
                  Readiness{" "}
                  {caseReadiness ? (
                    <span
                      className="admin-badge"
                      style={{
                        marginLeft: 6,
                        background: caseReadiness.ready
                          ? "var(--admin-success, #1b7f4e)"
                          : "var(--admin-error, #b42318)",
                        color: "#fff",
                      }}
                    >
                      {caseReadiness.ready ? "Ready" : "Blocked"}
                    </span>
                  ) : null}
                </h4>
                <p style={{ fontSize: 13, lineHeight: 1.6 }}>
                  Branch active jobs: <strong>{readiness?.activeJobs ?? "—"}</strong>
                  <br />
                  Branch pending promises: <strong>{readiness?.pendingPromises ?? "—"}</strong>
                </p>
                {caseReadiness?.blockers?.length ? (
                  <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 13 }}>
                    {caseReadiness.blockers.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 8 }}>
                    {caseReadiness?.ready
                      ? "No blockers for this case."
                      : "Case readiness unavailable."}
                  </p>
                )}
                {caseReadiness?.shortlist?.length ? (
                  <div style={{ marginTop: 10, fontSize: 13 }}>
                    <strong>Shortlist</strong>
                    <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                      {caseReadiness.shortlist.map((tech) => (
                        <li key={tech.technicianId}>
                          {tech.name || tech.technicianId.slice(-6)}
                          {tech.why?.length ? ` — ${tech.why.join(", ")}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>

              <section>
                <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
                  Promises ({promises.length})
                </h4>
                {promises.length === 0 ? (
                  <p style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>
                    No promises on this case.
                  </p>
                ) : (
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: 13 }}>
                    {promises.map((item) => (
                      <li
                        key={item._id}
                        style={{
                          padding: "8px 0",
                          borderBottom: "1px solid var(--admin-border, #e5e5e5)",
                        }}
                      >
                        <strong>{item.type || "Promise"}</strong> · {item.status || "—"}
                        <br />
                        <span style={{ color: "var(--admin-text-dim)" }}>
                          {item.description || "No description"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section style={{ gridColumn: "1 / -1" }}>
                <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
                  Change history ({history.length})
                </h4>
                {history.length === 0 ? (
                  <p style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>
                    No history recorded.
                  </p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>When</th>
                          <th>Field</th>
                          <th>From</th>
                          <th>To</th>
                          <th>Actor</th>
                          <th>Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((entry, index) => (
                          <tr key={`${entry.at}-${entry.field}-${index}`}>
                            <td>{entry.at ? new Date(entry.at).toLocaleString("en-IN") : "—"}</td>
                            <td>{entry.field || "—"}</td>
                            <td>
                              <code style={{ fontSize: 11 }}>
                                {JSON.stringify(entry.previous ?? null)}
                              </code>
                            </td>
                            <td>
                              <code style={{ fontSize: 11 }}>
                                {JSON.stringify(entry.next ?? null)}
                              </code>
                            </td>
                            <td>{entry.actorRole || "—"}</td>
                            <td>{entry.reason || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
