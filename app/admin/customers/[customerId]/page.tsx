"use client";

import Link from "next/link";
import CustomerBookingTimelineDetails from "@/app/admin/components/CustomerBookingTimelineDetails";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { getCustomerServiceHistory } from "@/app/lib/admin-appliance-mappings-api";
import type { CustomerServiceHistory, CustomerServiceBooking } from "@/app/types/customer-history";
import type { CustomerHistoryTimelineEvent } from "@/app/types/customer-history";

const PAGE_SIZE = 20;

function dateLabel(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function serviceName(booking: CustomerServiceBooking): string {
  if (booking.serviceType) return booking.serviceType.replaceAll("_", " ");
  const service = booking.serviceId;
  if (service && typeof service === "object") return service.name || service.slug || "Service";
  return "Service";
}

function eventIcon(type: string): string {
  switch (type) {
    case "booking": return "📋";
    case "job_completion": return "✅";
    case "cancellation": return "❌";
    case "payment": return "💰";
    case "invoice": return "🧾";
    case "visit": return "🔧";
    case "part_transaction": return "📦";
    case "warranty": return "🛡️";
    case "feedback": return "⭐";
    case "follow_up": return "🔄";
    default: return "•";
  }
}

function statusBadgeColor(status: string): string {
  const s = (status || "").toUpperCase();
  if (s === "COMPLETED" || s === "PAYMENT_COLLECTED") return "var(--admin-success)";
  if (s === "CANCELLED" || s === "USER_CANCELLED" || s === "ADMIN_CANCELLED" || s === "DECLINED") return "var(--admin-error)";
  if (s === "PENDING_ACCEPTANCE" || s === "RESCHEDULED") return "var(--admin-warning)";
  return "var(--admin-accent)";
}

function technicianName(booking: CustomerServiceBooking): string | null {
  const tech = booking.technicianId;
  if (tech && typeof tech === "object" && tech.name) return String(tech.name);
  return null;
}

export default function AdminCustomerServiceHistoryPage() {
  const params = useParams<{ customerId: string }>();
  const customerId = Array.isArray(params.customerId) ? params.customerId[0] : params.customerId;
  const { token } = useAuth();
  const [history, setHistory] = useState<CustomerServiceHistory | null>(null);
  const [page, setPage] = useState(1);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const mounted = useRef(true);

  const retry = useCallback(async () => {
    if (!token || !customerId) return;
    setLoading(true); setError("");
    try {
      setHistory(await getCustomerServiceHistory(token, customerId, page, PAGE_SIZE, phone || undefined));
    } catch (cause) {
      setHistory(null);
      setError(cause instanceof Error ? cause.message : "Could not load customer history.");
    } finally {
      setLoading(false);
    }
  }, [customerId, page, phone, token]);

  useEffect(() => {
    if (!token || !customerId) return;
    mounted.current = true;
    getCustomerServiceHistory(token, customerId, page, PAGE_SIZE, phone || undefined)
      .then((result) => { if (mounted.current) setHistory(result); })
      .catch((cause: unknown) => { if (mounted.current) { setHistory(null); setError(cause instanceof Error ? cause.message : "Could not load customer history."); } })
      .finally(() => { if (mounted.current) setLoading(false); });
    return () => { mounted.current = false; };
  }, [customerId, page, phone, token]);

  const changePage = (nextPage: number) => { setLoading(true); setError(""); setPage(nextPage); };
  const totalPages = history?.pagination.totalPages || 1;
  const timeline = history?.unifiedTimeline || [];
  const activeWarranties = (history?.bookings || []).filter(
    (b) => Array.isArray(b.warranties) && b.warranties.some((w: any) => w.status === 'ACTIVE')
  ).length;
  const partsRecorded = (history?.bookings || []).filter(
    (b) => b.partsHistory?.availability === 'RECORDED'
  ).length;
  const openFollowUps = (history?.unifiedTimeline || []).filter(
    (e) => e.type === 'follow_up' && e.data.status === 'OPEN'
  ).length;

  return <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: "0 8px" }}>
    <Link href="/admin/appliance-mappings" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ alignSelf: "flex-start" }}>← Customer & appliance lookup</Link>

    <section className="admin-card" style={{ padding: 20 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ display: "block", fontSize: 11, color: "var(--admin-text-muted)", textTransform: "uppercase", letterSpacing: 0.7, marginBottom: 6 }}>Search customer by phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter phone number"
            className="admin-input"
          />
        </div>
        <button className="admin-btn admin-btn-primary admin-btn-sm" onClick={() => { setPage(1); retry(); }} disabled={loading} style={{ height: "38px" }}>
          {loading ? "Searching…" : "Search by phone"}
        </button>
        <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => { setPhone(""); setPage(1); retry(); }} disabled={loading} style={{ height: "38px" }}>
          Clear
        </button>
      </div>
    </section>

    {loading ? <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Loading customer history…</p></div> : !history ? <div className="admin-card" style={{ padding: 18 }} role="alert"><p style={{ color: "var(--admin-error)" }}>{error || "Customer or service history not found."}</p><button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => void retry()} style={{ marginTop: 12 }}>Try again</button></div> : <>
      <section className="admin-card" style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ fontSize: 11, color: "var(--admin-text-muted)", textTransform: "uppercase", letterSpacing: 0.7, marginBottom: 6 }}>Customer profile</div>
            <h2 style={{ fontSize: 23, fontWeight: 800, marginTop: 0, marginBottom: 4 }}>{history.customer.fullName || "Customer"}</h2>
            <p style={{ color: "var(--admin-text-dim)", fontSize: 13, marginTop: 0 }}>{history.customer.phone || "No phone"}{history.customer.email ? ` · ${history.customer.email}` : ""}</p>
          </div>
          <div style={{ textAlign: "right", color: "var(--admin-text-dim)", fontSize: 12, minWidth: 200 }}>
            <div style={{ fontSize: 11, color: "var(--admin-text-muted)", textTransform: "uppercase", letterSpacing: 0.7, marginBottom: 4 }}>Customer since</div>
            <strong style={{ display: "block", fontSize: 15 }}>{dateLabel(history.customer.createdAt)}</strong>
            <div style={{ marginTop: 6, fontSize: 12 }}>{history.pagination.total} service booking(s)</div>
          </div>
        </div>
      </section>

      <section className="admin-card" style={{ padding: 20, marginTop: 0 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 0 }}>
          <div style={{ flex: 1, minWidth: 140, display: "flex", flexDirection: "column", gap: 6, padding: 12, border: "1px solid var(--admin-border)", borderRadius: 8, background: "var(--admin-surface-2)" }}>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)", textTransform: "uppercase", letterSpacing: 0.5 }}>Total bookings</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "var(--admin-text)" }}>{history.pagination.total}</div>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)" }}>Customer-wide</div>
          </div>
          <div style={{ flex: 1, minWidth: 140, display: "flex", flexDirection: "column", gap: 6, padding: 12, border: "1px solid var(--admin-border)", borderRadius: 8, background: "var(--admin-surface-2)" }}>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)", textTransform: "uppercase", letterSpacing: 0.5 }}>Active warranties</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "var(--admin-text)" }}>{activeWarranties}</div>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)" }}>On this page</div>
          </div>
          <div style={{ flex: 1, minWidth: 140, display: "flex", flexDirection: "column", gap: 6, padding: 12, border: "1px solid var(--admin-border)", borderRadius: 8, background: "var(--admin-surface-2)" }}>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)", textTransform: "uppercase", letterSpacing: 0.5 }}>Parts recorded</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "var(--admin-text)" }}>{partsRecorded}</div>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)" }}>On this page</div>
          </div>
          <div style={{ flex: 1, minWidth: 140, display: "flex", flexDirection: "column", gap: 6, padding: 12, border: "1px solid var(--admin-border)", borderRadius: 8, background: "var(--admin-surface-2)" }}>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)", textTransform: "uppercase", letterSpacing: 0.5 }}>Open follow-ups</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "var(--admin-text)" }}>{openFollowUps}</div>
            <div style={{ fontSize: 10, color: "var(--admin-text-muted)" }}>On this page</div>
          </div>
        </div>
      </section>

      <section className="admin-card" style={{ padding: 20 }}>
        <div style={{ marginBottom: 10 }}>
          <h3 style={{ fontSize: 17, fontWeight: 750 }}>Unified service timeline ({timeline.length} events)</h3>
          <p style={{ color: "var(--admin-text-dim)", fontSize: 12, marginTop: 3 }}>All service events in chronological order — bookings, visits, parts, invoices, feedback, follow-ups and more.</p>
        </div>
        {!timeline.length ? <div className="admin-empty"><p>No service events found for this customer.</p></div> : <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{timeline.map((event) => {
          const d = event.data as Record<string, string | number | boolean | null | undefined>;
          return (
          <div key={`${event.bookingId}-${event.type}-${event.timestamp}`} className="admin-card" style={{ padding: 12, borderLeft: "4px solid var(--admin-accent)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 16 }}>{eventIcon(event.type)}</span>
              <strong style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--admin-text-muted)" }}>{event.type.replaceAll("_", " ")}</strong>
              <span style={{ fontSize: 12, color: "var(--admin-text-dim)" }}>{dateLabel(event.timestamp)}</span>
            </div>
            <div style={{ fontSize: 13, color: "var(--admin-text)" }}>
              {d.status && <span style={{ display: "block", marginBottom: 2 }}><strong>Status:</strong> {d.status}</span>}
              {d.serviceType && <span style={{ display: "block", marginBottom: 2 }}><strong>Service:</strong> {String(d.serviceType).replaceAll("_", " ")}</span>}
              {d.invoiceNumber && <span style={{ display: "block", marginBottom: 2 }}><strong>Invoice:</strong> {d.invoiceNumber} · ₹{(Number(d.totalAmount) || 0) / 100}</span>}
              {d.rating && <span style={{ display: "block", marginBottom: 2 }}><strong>Feedback rating:</strong> {d.rating}</span>}
              {d.condition && <span style={{ display: "block", marginBottom: 2 }}><strong>Part condition:</strong> {d.condition}</span>}
              {d.ownerId && <span style={{ display: "block", marginBottom: 2 }}><strong>Follow-up owner:</strong> {String(d.ownerId).slice(-6)}</span>}
              {d.dueDate && <span style={{ display: "block", marginBottom: 2 }}><strong>Due:</strong> {dateLabel(String(d.dueDate))}</span>}
              {d.resolution && <span style={{ display: "block", marginBottom: 2 }}><strong>Resolution:</strong> {d.resolution}</span>}
              <span style={{ display: "block", marginTop: 4, fontSize: 11, color: "var(--admin-text-muted)" }}>Booking: {event.bookingId}</span>
            </div>
          </div>
          );
        })}</div>}
      </section>

      <section>
        <div style={{ marginBottom: 10 }}>
          <h3 style={{ fontSize: 17, fontWeight: 750 }}>Appliances ({history.appliances.length})</h3>
          <p style={{ color: "var(--admin-text-dim)", fontSize: 12, marginTop: 3 }}>Mappings associated with this customer’s returned service history.</p>
        </div>
        {!history.appliances.length ? <div className="admin-empty"><p>No appliances are associated with the bookings on this page.</p></div> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12 }}>{history.appliances.map((appliance) => <div className="admin-card" key={appliance._id} style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10, border: "1px solid var(--admin-border)", borderRadius: 8, background: "var(--admin-surface)" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: "var(--admin-text)" }}>{appliance.serialNumber}</div>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--admin-accent)", background: "var(--admin-accent-soft)", padding: "2px 8px", borderRadius: 4 }}>{appliance.serviceBookingIds.length} booking(s) on this page</span>
          </div>
          <p style={{ color: "var(--admin-text-dim)", fontSize: 13, margin: 0 }}>{[appliance.brand, appliance.modelNumber].filter(Boolean).join(" / ") || "Brand/model not recorded"}</p>
          <div style={{ display: "flex", gap: 12, alignItems: "center", color: "var(--admin-text-muted)", fontSize: 12 }}>
            <span>Mapped {dateLabel(appliance.mappedAt)}</span>
            <Link aria-label={`View timeline for appliance ${appliance.serialNumber}`} className="admin-btn admin-btn-ghost admin-btn-sm" href={`/admin/appliance-mappings?serial=${encodeURIComponent(appliance.serialNumber)}`}>Timeline</Link>
          </div>
        </div>)}</div>}
      </section>

      <section>
        <div style={{ marginBottom: 10 }}>
          <h3 style={{ fontSize: 17, fontWeight: 750 }}>Service history</h3>
          <p style={{ color: "var(--admin-text-dim)", fontSize: 12, marginTop: 3 }}>Newest bookings first, paginated by the backend.</p>
        </div>
        {!history.bookings.length ? <div className="admin-empty"><p>No service bookings found for this customer.</p></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Booking date</th><th>Service</th><th>Appliance</th><th>Status</th><th>Details</th></tr></thead><tbody>{history.bookings.map((booking) => <Fragment key={booking._id}>
          <tr>
            <td>{dateLabel(booking.createdAt)}</td>
            <td>
              <div style={{ fontWeight: 650 }}>{serviceName(booking)}</div>
              {technicianName(booking) && <div style={{ fontSize: 11, color: "var(--admin-text-muted)", marginTop: 2 }}>Technician: {technicianName(booking)}</div>}
              {!technicianName(booking) && booking.contactPhone && <div style={{ fontSize: 11, color: "var(--admin-text-muted)", marginTop: 2 }}>{booking.contactPhone}</div>}
            </td>
            <td>{booking.appliance?.serialNumber ? <Link href={`/admin/appliance-mappings?serial=${encodeURIComponent(booking.appliance.serialNumber)}`}>{booking.appliance.serialNumber}</Link> : [booking.productDetails?.brand, booking.productDetails?.modelNumber].filter(Boolean).join(" / ") || "—"}</td>
            <td>
              <span className="admin-badge" style={{ backgroundColor: statusBadgeColor(booking.status), color: "#fff", fontSize: 11, padding: "2px 8px", borderRadius: 4 }}>{booking.status.replaceAll("_", " ")}</span>
              {booking.jobCompletion?.jobClosed === true && <small style={{ display: "block", color: "var(--admin-text-muted)", marginTop: 4 }}>Closed {dateLabel(String(booking.jobCompletion.jobClosedAt || ""))}</small>}
            </td>
            <td><Link className="admin-btn admin-btn-secondary admin-btn-sm" href={`/admin/bookings/${encodeURIComponent(booking._id)}`}>Booking details</Link></td>
          </tr>
          <tr><td colSpan={5}><CustomerBookingTimelineDetails booking={booking} /></td></tr>
        </Fragment>)}</tbody></table></div>}
      </section>

      {history.historyLimitations.length > 0 && <details className="admin-card" style={{ padding: 14 }}><summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 650 }}>History coverage notes</summary><ul style={{ margin: "10px 0 0", paddingLeft: 20, color: "var(--admin-text-dim)", fontSize: 12 }}>{history.historyLimitations.map((limitation) => <li key={limitation} style={{ marginTop: 5 }}>{limitation}</li>)}</ul></details>}
      {history.pagination.totalPages > 1 && <div className="admin-pagination"><span>Page {history.pagination.page} of {history.pagination.totalPages}</span><div className="admin-pagination-btns"><button className="admin-pagination-btn" aria-label="Previous history page" disabled={loading || page <= 1} onClick={() => changePage(page - 1)}>‹</button><button className="admin-pagination-btn" aria-label="Next history page" disabled={loading || page >= totalPages} onClick={() => changePage(page + 1)}>›</button></div></div>}
    </>}
  </div>;
}
