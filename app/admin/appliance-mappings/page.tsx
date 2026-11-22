"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import {
  addAppliancePhone,
  getApplianceServiceTimeline,
  getApplianceMappingBySerial,
  getCustomerServiceHistory,
  listApplianceMappings,
  mapApplianceToCustomer,
  searchApplianceMappingsByPhone,
  type ApplianceMappingListResponse,
} from "@/app/lib/admin-appliance-mappings-api";
import type {
  ApplianceServiceTimeline,
  ApplianceMappingSearchResult,
  CustomerApplianceMapping,
  CustomerServiceBooking,
} from "@/app/types/customer-history";
import CustomerBookingTimelineDetails from "@/app/admin/components/CustomerBookingTimelineDetails";

const PAGE_SIZE = 20;
const EMPTY_PAGE: ApplianceMappingListResponse = { data: [], total: 0, page: 1, limit: PAGE_SIZE };

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function displayDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { dateStyle: "medium" });
}

export default function AdminApplianceMappingsPage() {
  return <Suspense fallback={<div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /></div>}><AdminApplianceMappingsContent /></Suspense>;
}

function AdminApplianceMappingsContent() {
  const { token } = useAuth();
  const searchParams = useSearchParams();
  const handledQuery = useRef(false);
  const [phoneQuery, setPhoneQuery] = useState(() => searchParams.get("phone") || "");
  const [serialQuery, setSerialQuery] = useState(() => searchParams.get("serial") || "");
  const [search, setSearch] = useState<ApplianceMappingSearchResult | null>(null);
  const [phoneHistory, setPhoneHistory] = useState<CustomerServiceBooking[]>([]);
  const [phoneHistoryError, setPhoneHistoryError] = useState("");
  const [phoneHistoryLoading, setPhoneHistoryLoading] = useState(false);
  const [serialMapping, setSerialMapping] = useState<CustomerApplianceMapping | null>(null);
  const [selectedMapping, setSelectedMapping] = useState<CustomerApplianceMapping | null>(null);
  const [timeline, setTimeline] = useState<ApplianceServiceTimeline | null>(null);
  const [timelinePage, setTimelinePage] = useState(1);
  const [timelineReload, setTimelineReload] = useState(0);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState("");
  const [mappings, setMappings] = useState(EMPTY_PAGE);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [success, setSuccess] = useState("");
  const [mapSerial, setMapSerial] = useState("");
  const [mapBrand, setMapBrand] = useState("");
  const [mapModel, setMapModel] = useState("");
  const [mapBookingId, setMapBookingId] = useState("");
  const [extraPhone, setExtraPhone] = useState("");
  const [confirmMap, setConfirmMap] = useState(false);
  const [confirmPhone, setConfirmPhone] = useState(false);

  const refreshMappings = useCallback(async (nextPage = page) => {
    if (!token) return;
    setListLoading(true);
    setListError("");
    try {
      const result = await listApplianceMappings(token, nextPage, PAGE_SIZE);
      setMappings(result);
      setPage(result.page);
    } catch (cause) {
      setListError(errorMessage(cause, "Could not load appliance mappings."));
    } finally {
      setListLoading(false);
    }
  }, [page, token]);

  const lookupPhone = useCallback(async (phone: string) => {
    if (!token) return;
    setError(""); setSuccess(""); setLoading(true); setSerialMapping(null); setTimeline(null); setTimelinePage(1);
    setPhoneHistory([]); setPhoneHistoryError(""); setPhoneHistoryLoading(false);
    try {
      const result = await searchApplianceMappingsByPhone(token, phone.trim());
      setSearch(result);
      setMapBookingId(result.bookings[0]?._id || "");
      const appliance = result.appliances[0];
      const booking = result.bookings.find((row) => row.productDetails?.serialNumber) || result.bookings[0];
      setMapSerial(appliance?.serialNumber || booking?.productDetails?.serialNumber || "");
      setMapBrand(appliance?.brand || booking?.productDetails?.brand || "");
      setMapModel(appliance?.modelNumber || booking?.productDetails?.modelNumber || "");
      setSelectedMapping(appliance || null);
      if (result.user?.role === "CUSTOMER") {
        setPhoneHistoryLoading(true);
        try {
          const history = await getCustomerServiceHistory(token, result.user._id, 1, 100);
          setPhoneHistory(history.bookings);
        } catch (cause) {
          setPhoneHistoryError(errorMessage(cause, "Customer-owned booking details could not be loaded."));
        } finally {
          setPhoneHistoryLoading(false);
        }
      }
    } catch (cause) {
      setError(errorMessage(cause, "Phone lookup failed."));
      setSearch(null);
      setSelectedMapping(null);
    } finally { setLoading(false); }
  }, [token]);

  const lookupSerial = useCallback(async (serial: string) => {
    if (!token) return;
    setError(""); setSuccess(""); setLoading(true); setSearch(null); setTimeline(null); setTimelinePage(1);
    try {
      const mapping = await getApplianceMappingBySerial(token, serial.trim());
      setSerialMapping(mapping);
      setSelectedMapping(mapping);
      setMapSerial(mapping.serialNumber);
      setMapBrand(mapping.brand || "");
      setMapModel(mapping.modelNumber || "");
      setMapBookingId(mapping.primaryBookingId || "");
    } catch (cause) {
      setError(errorMessage(cause, "Appliance mapping not found."));
      setSerialMapping(null);
      setSelectedMapping(null);
    } finally { setLoading(false); }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    listApplianceMappings(token, 1, PAGE_SIZE)
      .then((result) => { if (active) { setMappings(result); setPage(result.page); } })
      .catch((cause: unknown) => { if (active) setListError(errorMessage(cause, "Could not load appliance mappings.")); })
      .finally(() => { if (active) setListLoading(false); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!token || handledQuery.current) return;
    const phone = searchParams.get("phone");
    const serial = searchParams.get("serial");
    if (!phone && !serial) { handledQuery.current = true; return; }
    handledQuery.current = true;
    const timer = window.setTimeout(() => {
      if (phone) void lookupPhone(phone);
      else if (serial) void lookupSerial(serial);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [lookupPhone, lookupSerial, searchParams, token]);

  useEffect(() => {
    if (!token || !selectedMapping) return;
    let active = true;
    getApplianceServiceTimeline(token, selectedMapping.serialNumber, timelinePage, PAGE_SIZE)
      .then((result) => { if (active) setTimeline(result); })
      .catch((cause: unknown) => { if (active) { setTimeline(null); setTimelineError(errorMessage(cause, "Could not load this appliance timeline.")); } })
      .finally(() => { if (active) setTimelineLoading(false); });
    return () => { active = false; };
  }, [selectedMapping, timelinePage, timelineReload, token]);

  const submitPhoneSearch = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); void lookupPhone(phoneQuery); };
  const submitSerialLookup = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); void lookupSerial(serialQuery); };

  const saveMapping = async () => {
    if (!token || !search) return;
    setSaving(true); setError(""); setSuccess("");
    try {
      const mapping = await mapApplianceToCustomer(token, {
        phone: search.phone,
        serialNumber: mapSerial.trim(),
        ...(mapBrand.trim() ? { brand: mapBrand.trim() } : {}),
        ...(mapModel.trim() ? { modelNumber: mapModel.trim() } : {}),
        ...(mapBookingId ? { bookingId: mapBookingId } : {}),
      });
      setSerialMapping(mapping); setSelectedMapping(mapping); setConfirmMap(false);
      setSuccess(`Serial ${mapping.serialNumber} is associated with ${search.phone}.`);
      await Promise.all([lookupPhone(search.phone), refreshMappings()]);
    } catch (cause) { setError(errorMessage(cause, "Could not map this appliance.")); setConfirmMap(false); }
    finally { setSaving(false); }
  };

  const saveAdditionalPhone = async () => {
    const serial = selectedMapping?.serialNumber || serialMapping?.serialNumber;
    if (!token || !serial || !extraPhone.trim()) return;
    setSaving(true); setError(""); setSuccess("");
    try {
      const mapping = await addAppliancePhone(token, serial, extraPhone.trim());
      setSelectedMapping(mapping); setSerialMapping(mapping); setExtraPhone(""); setConfirmPhone(false);
      setSuccess(`Phone ${extraPhone.trim()} was associated with ${mapping.serialNumber}.`);
      await refreshMappings();
      if (search) await lookupPhone(search.phone);
    } catch (cause) { setError(errorMessage(cause, "Could not add this phone.")); setConfirmPhone(false); }
    finally { setSaving(false); }
  };

  const selectMapping = (mapping: CustomerApplianceMapping) => {
    setTimeline(null); setTimelinePage(1); setTimelineError(""); setTimelineLoading(true);
    setSelectedMapping(mapping); setSerialMapping(mapping); setSerialQuery(mapping.serialNumber);
    setMapSerial(mapping.serialNumber); setMapBrand(mapping.brand || ""); setMapModel(mapping.modelNumber || "");
    setError("");
  };

  const changeTimelinePage = (nextPage: number) => {
    setTimelineLoading(true);
    setTimelineError("");
    setTimelinePage(nextPage);
  };

  const retryTimeline = () => {
    setTimelineLoading(true);
    setTimelineError("");
    setTimelineReload((value) => value + 1);
  };

  const totalPages = Math.max(1, Math.ceil(mappings.total / (mappings.limit || PAGE_SIZE)));
  const customers = timeline?.customers || [];

  return <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: "0 8px" }}>
    <header>
      <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>Customer & Appliance Timeline</h2>
      <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 5, maxWidth: 700 }}>Find customers by phone or appliances by serial, review service records, and manage customer associations.</p>
    </header>

    {(error || success) && <div role={error ? "alert" : "status"} className="admin-card" style={{ padding: 13, color: error ? "var(--admin-error)" : "var(--admin-success)" }}>{error || success}</div>}

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 14 }}>
      <form className="admin-card" onSubmit={submitPhoneSearch} style={{ padding: 18 }}>
        <label><span className="admin-label">Search customer phone</span><input className="admin-input" inputMode="tel" autoComplete="tel" placeholder="10 digit phone number" value={phoneQuery} onChange={(event) => setPhoneQuery(event.target.value)} /></label>
        <button className="admin-btn admin-btn-primary" type="submit" disabled={loading || !phoneQuery.trim()} style={{ marginTop: 12 }}>Search by phone</button>
      </form>
      <form className="admin-card" onSubmit={submitSerialLookup} style={{ padding: 18 }}>
        <label><span className="admin-label">Lookup appliance serial</span><input className="admin-input" placeholder="Appliance serial number" value={serialQuery} onChange={(event) => setSerialQuery(event.target.value)} /></label>
        <button className="admin-btn admin-btn-secondary" type="submit" disabled={loading || !serialQuery.trim()} style={{ marginTop: 12 }}>Lookup serial</button>
      </form>
    </div>

    {loading && <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Searching…</p></div>}

    {search && !loading && <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 330px), 1fr))", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ fontSize: 16, fontWeight: 750, marginBottom: 12 }}>Customer lookup · {search.phone}</h3>
            {search.user ? <>
              <p style={{ fontWeight: 700 }}>{search.user.fullName || "Customer"}</p>
              <p style={{ color: "var(--admin-text-dim)", fontSize: 13, marginTop: 4 }}>{search.user.phone} {search.user.email ? `· ${search.user.email}` : ""}</p>
              {search.user && <Link className="admin-btn admin-btn-secondary admin-btn-sm" style={{ marginTop: 12 }} href={`/admin/customers/${encodeURIComponent(search.user._id)}`}>Open customer service history</Link>}
            </> : <p style={{ color: "var(--admin-text-dim)", fontSize: 13 }}>No customer account found. Contact-phone bookings and appliance mappings can still be reviewed.</p>}
        </div>
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ fontSize: 16, fontWeight: 750, marginBottom: 12 }}>Phone service history ({search.bookings.length})</h3>
          {!search.bookings.length ? <p style={{ color: "var(--admin-text-dim)", fontSize: 13 }}>No bookings found for this phone.</p> : <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {search.bookings.map((booking) => <div key={booking._id} style={{ border: "1px solid var(--admin-border)", borderRadius: 10, padding: 11 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, fontSize: 13 }}><strong>{booking.serviceName || booking.productDetails?.brand || "Service booking"}</strong><span className="admin-badge admin-badge-ghost">{booking.status}</span></div>
              <p style={{ fontSize: 12, color: "var(--admin-text-dim)", marginTop: 5 }}>{displayDate(booking.createdAt)} · {booking.productDetails?.serialNumber || "No serial recorded"}</p>
              <Link href={`/admin/bookings/${encodeURIComponent(booking._id)}`} style={{ fontSize: 12, color: "var(--admin-info)" }}>Open booking →</Link>
              {phoneHistory.find((row) => row._id === booking._id) && <CustomerBookingTimelineDetails booking={phoneHistory.find((row) => row._id === booking._id)!} />}
            </div>)}
          </div>}
          {phoneHistoryLoading && <p style={{ color: "var(--admin-text-dim)", fontSize: 12, marginTop: 8 }}>Loading linked visits, parts, warranty and invoice details…</p>}
          {phoneHistoryError && <p role="status" style={{ color: "var(--admin-text-muted)", fontSize: 12, marginTop: 8 }}>{phoneHistoryError} Use the booking details page for the source record.</p>}
          {search.bookings.length > 0 && <small style={{ display: "block", color: "var(--admin-text-muted)", marginTop: 8 }}>Phone matches identify contact details only. Confirm the correct booking and appliance before creating a link.</small>}
        </div>
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ fontSize: 16, fontWeight: 750, marginBottom: 12 }}>Mapped appliances ({search.appliances.length})</h3>
          {!search.appliances.length ? <p style={{ color: "var(--admin-text-dim)", fontSize: 13 }}>No appliances are currently mapped to this phone.</p> : search.appliances.map((mapping) => <button type="button" key={mapping._id} className="admin-btn admin-btn-ghost" onClick={() => selectMapping(mapping)} style={{ width: "100%", justifyContent: "space-between", marginBottom: 6 }}><span>{mapping.serialNumber}</span><small>{mapping.phones.length} phone(s)</small></button>)}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ fontSize: 16, fontWeight: 750, marginBottom: 12 }}>Map appliance to this customer</h3>
          <label><span className="admin-label">Serial number *</span><input className="admin-input" value={mapSerial} onChange={(event) => setMapSerial(event.target.value)} required /></label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, marginTop: 10 }}>
            <label><span className="admin-label">Brand</span><input className="admin-input" value={mapBrand} onChange={(event) => setMapBrand(event.target.value)} /></label>
            <label><span className="admin-label">Model</span><input className="admin-input" value={mapModel} onChange={(event) => setMapModel(event.target.value)} /></label>
          </div>
          <label style={{ display: "block", marginTop: 10 }}><span className="admin-label">Attach booking (optional)</span><select className="admin-input" value={mapBookingId} onChange={(event) => setMapBookingId(event.target.value)}><option value="">No booking selected</option>{search.bookings.map((booking) => <option key={booking._id} value={booking._id}>{booking.serviceName || "Service"} · {displayDate(booking.createdAt)} · {booking._id.slice(-7)}</option>)}</select></label>
          <p style={{ color: "var(--admin-text-dim)", fontSize: 12, marginTop: 8 }}>Customer phone: {search.phone}. Attaching a booking also updates its appliance serial in the backend.</p>
          <button className="admin-btn admin-btn-primary" onClick={() => setConfirmMap(true)} disabled={saving || !mapSerial.trim()} style={{ marginTop: 12 }}>Map serial to customer</button>
        </div>
        {selectedMapping && <ApplianceTimeline mapping={selectedMapping} timeline={timeline} timelinePage={timelinePage} timelineLoading={timelineLoading || (!timeline && !timelineError)} timelineError={timelineError} customers={customers} onTimelinePageChange={changeTimelinePage} onRetryTimeline={retryTimeline} extraPhone={extraPhone} setExtraPhone={setExtraPhone} onAddPhone={() => setConfirmPhone(true)} saving={saving} />}
      </div>
    </section>}

    {!search && serialMapping && !loading && <ApplianceTimeline mapping={serialMapping} timeline={timeline} timelinePage={timelinePage} timelineLoading={timelineLoading || (!timeline && !timelineError)} timelineError={timelineError} customers={customers} onTimelinePageChange={changeTimelinePage} onRetryTimeline={retryTimeline} extraPhone={extraPhone} setExtraPhone={setExtraPhone} onAddPhone={() => setConfirmPhone(true)} saving={saving} />}

    <section className="admin-card" style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
        <div><h3 style={{ fontSize: 16, fontWeight: 750 }}>Appliance mapping directory</h3><p style={{ color: "var(--admin-text-dim)", fontSize: 12, marginTop: 3 }}>{mappings.total} mapping records</p></div>
        <button className="admin-btn admin-btn-secondary admin-btn-sm" disabled={listLoading} onClick={() => void refreshMappings()}>Refresh</button>
      </div>
      {listError && <div role="alert" style={{ marginBottom: 12, color: "var(--admin-error)" }}>{listError} <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => void refreshMappings()}>Retry</button></div>}
      {listLoading ? <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Loading mappings…</p></div> : mappings.data.length === 0 ? <div className="admin-empty"><p>No appliance mappings found.</p></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Serial</th><th>Customer phones</th><th>Brand / model</th><th>Primary booking</th><th>Updated</th><th /></tr></thead><tbody>{mappings.data.map((mapping) => <tr key={mapping._id}>
        <td style={{ fontWeight: 700 }}>{mapping.serialNumber}</td><td>{mapping.phones.length ? mapping.phones.join(", ") : "—"}</td><td>{[mapping.brand, mapping.modelNumber].filter(Boolean).join(" / ") || "—"}</td><td>{mapping.primaryBookingId ? <Link href={`/admin/bookings/${encodeURIComponent(mapping.primaryBookingId)}`}>{mapping.primaryBookingId.slice(-8)}</Link> : "—"}</td><td>{displayDate(mapping.updatedAt)}</td><td><button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => selectMapping(mapping)}>Timeline</button></td>
      </tr>)}</tbody></table></div>}
      {!listLoading && totalPages > 1 && <div className="admin-pagination"><span>Page {page} of {totalPages}</span><div className="admin-pagination-btns"><button className="admin-pagination-btn" aria-label="Previous mappings page" disabled={page <= 1} onClick={() => void refreshMappings(page - 1)}>‹</button><button className="admin-pagination-btn" aria-label="Next mappings page" disabled={page >= totalPages} onClick={() => void refreshMappings(page + 1)}>›</button></div></div>}
    </section>

    <ConfirmActionDialog open={confirmMap} title="Map this appliance?" description={`Associate serial ${mapSerial.trim()} with customer phone ${search?.phone || ""}${mapBookingId ? ` and booking ${mapBookingId}` : ""}.`} confirmLabel="Confirm mapping" busy={saving} onCancel={() => !saving && setConfirmMap(false)} onConfirm={() => void saveMapping()} />
    <ConfirmActionDialog open={confirmPhone} title="Add customer phone?" description={`Associate ${extraPhone.trim()} with appliance ${selectedMapping?.serialNumber || serialMapping?.serialNumber || ""}.`} confirmLabel="Add phone" busy={saving} onCancel={() => !saving && setConfirmPhone(false)} onConfirm={() => void saveAdditionalPhone()} />
  </div>;
}

function ApplianceTimeline({
  mapping, timeline, timelinePage, timelineLoading, timelineError, customers,
  onTimelinePageChange, onRetryTimeline, extraPhone, setExtraPhone, onAddPhone, saving,
}: {
  mapping: CustomerApplianceMapping;
  timeline: ApplianceServiceTimeline | null;
  timelinePage: number;
  timelineLoading: boolean;
  timelineError: string;
  customers: ApplianceServiceTimeline["customers"];
  onTimelinePageChange: (page: number) => void;
  onRetryTimeline: () => void;
  extraPhone: string;
  setExtraPhone: (phone: string) => void;
  onAddPhone: () => void;
  saving: boolean;
}) {
  const primary = timeline?.primaryBooking;
  const totalPages = timeline?.pagination.totalPages || 1;
  return <section className="admin-card" style={{ padding: 18 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
      <div><h3 style={{ fontSize: 17, fontWeight: 750 }}>Appliance timeline</h3><p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 4 }}>{mapping.serialNumber} · {[mapping.brand, mapping.modelNumber].filter(Boolean).join(" / ") || "Brand/model not recorded"}</p></div>
      {mapping.primaryBookingId && <Link className="admin-btn admin-btn-secondary admin-btn-sm" href={`/admin/bookings/${encodeURIComponent(mapping.primaryBookingId)}`}>Primary booking</Link>}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 14, marginTop: 16 }}>
      <div><strong style={{ fontSize: 13 }}>Associated phones</strong><div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>{mapping.phones.map((phone) => <span className="admin-badge admin-badge-ghost" key={phone}>{phone}</span>)}</div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}><input aria-label="Additional phone" className="admin-input" inputMode="tel" placeholder="Add phone number" value={extraPhone} onChange={(event) => setExtraPhone(event.target.value)} /><button className="admin-btn admin-btn-secondary admin-btn-sm" disabled={saving || !extraPhone.trim()} onClick={onAddPhone}>Add</button></div>
      </div>
      <div><strong style={{ fontSize: 13 }}>Customer accounts</strong>{customers.length ? customers.map((customer) => <div key={customer._id} style={{ marginTop: 7 }}><Link href={`/admin/customers/${encodeURIComponent(customer._id)}`} style={{ color: "var(--admin-info)" }}>{customer.fullName || customer.phone || customer._id}</Link><small style={{ display: "block", color: "var(--admin-text-muted)" }}>{customer.phone}</small></div>) : <p style={{ fontSize: 12, color: "var(--admin-text-dim)", marginTop: 7 }}>{timelineLoading ? "Checking associated customer records…" : "No customer account exists for the associated phone numbers."}</p>}</div>
    </div>
    {primary && <div style={{ marginTop: 14, border: "1px solid var(--admin-border)", borderRadius: 9, padding: 10, fontSize: 12 }}>
      <strong>Primary booking information</strong>
      <p style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>{primary.serviceName || primary.serviceType || "Service"} · {primary.status} · {displayDate(primary.createdAt)}</p>
    </div>}
    <h4 style={{ fontSize: 14, fontWeight: 700, margin: "18px 0 8px" }}>Relevant service history</h4>
    {timelineError && <div role="alert" style={{ color: "var(--admin-error)", fontSize: 13 }}><p>{timelineError}</p><button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={onRetryTimeline} style={{ marginTop: 7 }}>Retry timeline</button></div>}
    {timelineLoading ? <div className="admin-empty"><div className="admin-spinner" style={{ margin: "0 auto" }} /><p>Loading appliance service history…</p></div> : !timelineError && !timeline?.bookings.length ? <div className="admin-empty" style={{ padding: 18 }}><p>No bookings are linked by this appliance’s exact serial or explicit booking associations.</p></div> : timeline && <div style={{ display: "grid", gap: 9 }}>{timeline.bookings.map((booking) => {
      const service = booking.serviceId && typeof booking.serviceId === "object" ? booking.serviceId.name || booking.serviceId.slug : null;
      const technician = booking.technicianId && typeof booking.technicianId === "object" ? booking.technicianId.name : null;
      return <article key={booking._id} style={{ border: "1px solid var(--admin-border)", borderRadius: 10, padding: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <div><strong>{service || booking.serviceType || "Service booking"}</strong><p style={{ fontSize: 12, color: "var(--admin-text-dim)", marginTop: 4 }}>{displayDate(booking.createdAt)} · {booking.contactPhone || "No phone recorded"}{technician ? ` · ${technician}` : ""}</p></div>
          <span className="admin-badge admin-badge-ghost">{booking.status.replaceAll("_", " ")}</span>
        </div>
        <Link className="admin-btn admin-btn-secondary admin-btn-sm" href={`/admin/bookings/${encodeURIComponent(booking._id)}`} style={{ marginTop: 8 }}>Booking details</Link>
        <CustomerBookingTimelineDetails booking={booking} />
      </article>;
    })}</div>}
    {timeline && timeline.pagination.totalPages > 1 && <div className="admin-pagination"><span>Page {timelinePage} of {timeline.pagination.totalPages} · {timeline.pagination.total} booking(s)</span><div className="admin-pagination-btns"><button className="admin-pagination-btn" aria-label="Previous appliance history page" disabled={timelinePage <= 1 || timelineLoading} onClick={() => onTimelinePageChange(timelinePage - 1)}>‹</button><button className="admin-pagination-btn" aria-label="Next appliance history page" disabled={timelinePage >= totalPages || timelineLoading} onClick={() => onTimelinePageChange(timelinePage + 1)}>›</button></div></div>}
    {timeline?.historyLimitations.length ? <details style={{ marginTop: 10, color: "var(--admin-text-muted)", fontSize: 12 }}><summary style={{ cursor: "pointer" }}>Timeline coverage notes</summary><ul style={{ paddingLeft: 20, marginTop: 5 }}>{timeline.historyLimitations.map((note) => <li key={note}>{note}</li>)}</ul></details> : null}
  </section>;
}
