import Link from "next/link";
import type { CustomerServiceBooking } from "@/app/types/customer-history";

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function label(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  const object = record(value);
  if (object && typeof object.name === "string") return object.name;
  if (object && typeof object._id === "string") return object._id;
  return "—";
}

function dateLabel(value: unknown): string {
  if (typeof value !== "string" && !(value instanceof Date)) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function primitiveEntries(value: unknown): Array<[string, string]> {
  const object = record(value);
  if (!object) return [];
  return Object.entries(object)
    .filter(([, item]) => ["string", "number", "boolean"].includes(typeof item))
    .map(([key, item]) => [key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()), String(item)]);
}

export default function CustomerBookingTimelineDetails({ booking }: { booking: CustomerServiceBooking }) {
  const visits = booking.visits || [];
  const partRows = booking.partsHistory?.data || [];
  const transactions = booking.partsHistory?.inventoryTransactions || [];
  const warranties = booking.warranties || [];
  const feedback = record(booking.feedback);
  const completion = record(booking.jobCompletion);
  const claims = record(booking.warrantyClaims);
  const relatedIds = Array.from(new Set([
    label(booking.parentId),
    ...((Array.isArray(booking.claimBookingIds) ? booking.claimBookingIds : []).map(label)),
    ...((Array.isArray(booking.correctiveBookingIds) ? booking.correctiveBookingIds : []).map(label)),
  ].filter((id) => id !== "—" && id !== String(booking._id))));
  const invoiceEntries = primitiveEntries(booking.invoiceData);

  return <details style={{ marginTop: 8, borderTop: "1px solid var(--admin-border)", paddingTop: 8 }}>
    <summary style={{ cursor: "pointer", color: "var(--admin-info)", fontSize: 12, fontWeight: 650 }}>
      Record details · {visits.length} visit(s) · {partRows.length} part line(s) · {warranties.length} warranty record(s)
    </summary>
    <div style={{ display: "grid", gap: 12, paddingTop: 12, fontSize: 12 }}>
      <section>
        <strong>Job completion</strong>
        <p style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>
          {completion?.jobClosed === true ? "Closed" : "Not recorded as closed"}
          {completion?.jobClosedAt ? ` · ${dateLabel(completion.jobClosedAt)}` : ""}
          {completion?.paidAt ? ` · Paid ${dateLabel(completion.paidAt)}` : ""}
        </p>
        {typeof completion?.jobSheetRevision === "number" && <small style={{ color: "var(--admin-text-muted)" }}>Job sheet revision {completion.jobSheetRevision}</small>}
      </section>

      <section>
        <strong>Visits ({visits.length})</strong>
        {visits.length ? <div style={{ display: "grid", gap: 6, marginTop: 5 }}>{visits.map((visit, index) => <div key={String(visit._id || index)} style={{ border: "1px solid var(--admin-border)", borderRadius: 8, padding: 8 }}>
          <div>Visit {visit.visitOrder} · {visit.status}</div>
          <small style={{ color: "var(--admin-text-dim)" }}>In {dateLabel(visit.timeIn)} · Out {dateLabel(visit.timeOut)} · Technician {label(visit.technicianId)}</small>
          {visit.jobDescription && <p style={{ marginTop: 4, color: "var(--admin-text-dim)" }}>{visit.jobDescription}</p>}
        </div>)}</div> : <p style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>No linked visit records.</p>}
      </section>

      <section>
        <strong>Parts and inventory movements ({partRows.length + transactions.length})</strong>
        {partRows.length || transactions.length ? <div style={{ display: "grid", gap: 4, marginTop: 5 }}>
          {partRows.map((part, index) => <div key={`part-${index}`} style={{ color: "var(--admin-text-dim)" }}>
            {label(part.partName || part.sparePartId)} · quantity {label(part.quantity)} · visit {label(part.visitOrder)} · installed {dateLabel(part.installedAt)}
          </div>)}
          {transactions.map((movement, index) => <div key={`movement-${index}`} style={{ color: "var(--admin-text-dim)" }}>
            {label(movement.type)} · quantity {label(movement.quantity)} · {label(record(movement.part)?.name)} · {dateLabel(movement.occurredAt)}
          </div>)}
        </div> : <p style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>{booking.partsHistory?.note || "No linked part records."}</p>}
      </section>

      <section>
        <strong>Warranty and related work</strong>
        {warranties.length ? <div style={{ display: "grid", gap: 4, marginTop: 5 }}>{warranties.map((warranty, index) => <div key={`warranty-${index}`} style={{ color: "var(--admin-text-dim)" }}>
          {label(warranty.type)} · {label(warranty.status)} · {label(warranty.description)} · {dateLabel(warranty.startDate)} – {dateLabel(warranty.endDate)}
        </div>)}</div> : <p style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>No linked warranty records.</p>}
        {claims?.isWarrantyClaim === true && <p style={{ marginTop: 5, color: "var(--admin-text-dim)" }}>This booking is marked as a warranty claim.</p>}
        {relatedIds.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>{relatedIds.map((id) => <Link key={id} className="admin-btn admin-btn-ghost admin-btn-sm" href={`/admin/bookings/${encodeURIComponent(id)}`}>Related booking {id.slice(-7)}</Link>)}</div>}
      </section>

      <section>
        <strong>Feedback</strong>
        {feedback ? <p style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>Rating {label(feedback.rating)} · {label(feedback.comment)} · Submitted {dateLabel(feedback.createdAt)}</p> : <p style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>No feedback record.</p>}
      </section>

      {invoiceEntries.length > 0 && <section>
        <strong>Invoice snapshot</strong>
        <dl style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 5, marginTop: 5 }}>
          {invoiceEntries.map(([key, value]) => <div key={key}><dt style={{ color: "var(--admin-text-muted)" }}>{key}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>}

      {booking.changeHistory?.length ? <p style={{ color: "var(--admin-text-muted)" }}>{booking.changeHistory.length} recorded booking change event(s).</p> : null}
    </div>
  </details>;
}
