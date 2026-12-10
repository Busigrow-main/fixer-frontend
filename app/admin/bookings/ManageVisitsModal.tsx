"use client";

import { useCallback, useEffect, useState } from "react";
import {
  filterAssignableTechnicians,
  needsAssignBeforeVisit,
  nextTechnicianVisitOrder,
  resolveVisitTechnicianId,
} from "@/app/lib/admin-manage-visits";
import StaffSlotModal from "@/app/admin/components/StaffSlotModal";
import { isFixxerStaff } from "@/app/lib/admin-schedule";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
const EMPTY_TECHNICIANS: TechOption[] = [];

type TechOption = {
  _id: string;
  name?: string;
  isActive?: boolean;
  idVerified?: boolean;
  employmentType?: string | null;
  availabilityStatus?: string | null;
};

type VisitRecord = {
  _id: string;
  visitOrder?: number;
  status?: string;
  scheduledDate?: string | null;
  timeIn?: string | null;
  timeOut?: string | null;
  jobDescription?: string | null;
  createdAt?: string;
};

const EMPTY_VISIT = {
  jobDescription: "",
  scheduledDate: "",
  timeIn: "",
  timeOut: "",
};

function formatVisitDate(value?: string | null): string {
  if (!value) return "Date not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return date.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatVisitTime(value?: string | null): string {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleTimeString("en-IN", {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ManageVisitsModal({
  bookingId,
  technicianId,
  technicians = EMPTY_TECHNICIANS,
  token,
  onClose,
  onAssigned,
}: {
  bookingId: string;
  technicianId?: string;
  technicians?: TechOption[];
  token: string;
  onClose: () => void;
  onAssigned?: () => void;
}) {
  const [visits, setVisits] = useState<VisitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickedTechId, setPickedTechId] = useState("");
  const [assignedTechId, setAssignedTechId] = useState("");
  const [slotForTechId, setSlotForTechId] = useState("");
  const [availableTechs, setAvailableTechs] = useState<TechOption[]>(technicians);
  const [showNewVisit, setShowNewVisit] = useState(false);
  const [newVisit, setNewVisit] = useState(EMPTY_VISIT);
  const [savingVisit, setSavingVisit] = useState(false);
  const [completingVisitId, setCompletingVisitId] = useState("");
  const [error, setError] = useState("");

  const assignableTechs = filterAssignableTechnicians(availableTechs);
  const bookingTechId = technicianId || assignedTechId;
  const effectiveTechId = resolveVisitTechnicianId(bookingTechId, pickedTechId);
  const orderedVisits = [...visits].sort(
    (a, b) =>
      Number(a.visitOrder || 0) - Number(b.visitOrder || 0) ||
      String(a.createdAt || a._id).localeCompare(String(b.createdAt || b._id)),
  );
  const nextVisitOrder = nextTechnicianVisitOrder(visits);

  const loadAvailableTechnicians = useCallback(async (): Promise<TechOption[]> => {
    try {
      const res = await fetch(`${API}/admin/technicians/available`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data;
      return technicians;
    } catch (err) {
      console.error(err);
      return technicians;
    }
  }, [technicians, token]);

  const loadVisits = useCallback(async (): Promise<VisitRecord[]> => {
    const res = await fetch(`${API}/admin/visits/booking/${bookingId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Could not load technician visits.");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  }, [bookingId, token]);

  const refreshVisits = useCallback(async () => {
    setLoading(true);
    try {
      setVisits(await loadVisits());
      setError("");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Could not load technician visits.");
    } finally {
      setLoading(false);
    }
  }, [loadVisits]);

  useEffect(() => {
    let active = true;
    void loadVisits()
      .then((data) => {
        if (active) {
          setVisits(data);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          console.error(err);
          setError(err instanceof Error ? err.message : "Could not load technician visits.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    void loadAvailableTechnicians().then((data) => {
      if (active) setAvailableTechs(data);
    });
    return () => {
      active = false;
    };
  }, [loadAvailableTechnicians, loadVisits]);

  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTechId) {
      setError("Select a technician before scheduling a visit.");
      return;
    }
    if (nextVisitOrder > 5) {
      setError("A booking can have up to five technician visits.");
      return;
    }

    setSavingVisit(true);
    setError("");
    try {
      // Assign booking when opening visits on an unassigned job.
      if (needsAssignBeforeVisit(bookingTechId)) {
        const assignRes = await fetch(`${API}/admin/bookings/${bookingId}/assign`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ technicianId: effectiveTechId }),
        });
        if (!assignRes.ok) {
          const errData = await assignRes.json().catch(() => ({}));
          throw new Error(
            (typeof errData?.message === "string" && errData.message) ||
              "Failed to assign technician",
          );
        }
        onAssigned?.();
      }

      const payload = {
        ...newVisit,
        visitOrder: nextVisitOrder,
        bookingId,
        technicianId: effectiveTechId,
      };
      if (payload.scheduledDate) payload.scheduledDate = new Date(payload.scheduledDate).toISOString();
      if (payload.timeIn) payload.timeIn = new Date(`1970-01-01T${payload.timeIn}:00.000Z`).toISOString();
      if (payload.timeOut) payload.timeOut = new Date(`1970-01-01T${payload.timeOut}:00.000Z`).toISOString();

      const res = await fetch(`${API}/admin/visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(`Failed to create visit: ${errData.message || "Unknown error"}`);
      }
      setShowNewVisit(false);
      setNewVisit(EMPTY_VISIT);
      await refreshVisits();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Could not create technician visit.");
    } finally {
      setSavingVisit(false);
    }
  };

  const completeVisit = async (visitId: string) => {
    setCompletingVisitId(visitId);
    setError("");
    try {
      const res = await fetch(`${API}/admin/visits/${visitId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: "COMPLETED" })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Could not complete the visit.");
      }
      await refreshVisits();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Could not complete the visit.");
    } finally {
      setCompletingVisitId("");
    }
  };

  if (slotForTechId) {
    return (
      <StaffSlotModal
        token={token}
        booking={{ _id: bookingId }}
        technicians={availableTechs.map((t) => ({ ...t, name: t.name || t._id }))}
        mode="assign"
        initialTechnicianId={slotForTechId}
        onClose={() => setSlotForTechId("")}
        onDone={() => {
          setAssignedTechId(slotForTechId);
          setPickedTechId(slotForTechId);
          setSlotForTechId("");
          onAssigned?.();
        }}
      />
    );
  }

  return (
    <div
      className="admin-modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget && !savingVisit && !completingVisitId) onClose();
      }}
    >
      <div
        className="admin-modal manage-visits-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-visits-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-modal-header manage-visits-header">
          <div>
            <span className="staff-slot-eyebrow">BOOKING OPERATIONS</span>
            <h2 id="manage-visits-title">Technician visits</h2>
            <p>Review completed work or schedule the next visit.</p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-ghost admin-btn-sm"
            disabled={savingVisit || !!completingVisitId}
            aria-label="Close technician visits"
            onClick={onClose}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="admin-modal-body manage-visits-body">
          {!technicianId && (
            <div className="manage-visits-note">
              <span className="material-symbols-outlined">info</span>
              <span>No technician is assigned yet. Choose one when scheduling the first visit.</span>
            </div>
          )}

          {error && (
            <div className="manage-visits-error" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="admin-btn admin-btn-ghost admin-btn-sm"
                disabled={loading}
                onClick={() => void refreshVisits()}
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="manage-visits-loading" role="status">Loading visits…</div>
          ) : orderedVisits.length ? (
            <div className="manage-visits-list">
              {orderedVisits.map((visit, index) => {
                const status = String(visit.status || "SCHEDULED").toUpperCase();
                return (
                  <article className="manage-visit-card" key={visit._id}>
                    <div className="manage-visit-main">
                      <div className="manage-visit-number">{String(index + 1).padStart(2, "0")}</div>
                      <div className="manage-visit-details">
                        <div className="manage-visit-title-row">
                          <h3>Visit {index + 1}</h3>
                          <span className={`admin-badge admin-badge-${status.toLowerCase()}`}>{status.replaceAll("_", " ")}</span>
                        </div>
                        <p className="manage-visit-description">{visit.jobDescription || "No visit notes provided."}</p>
                        <div className="manage-visit-meta">
                          <span>
                            <span className="material-symbols-outlined">calendar_today</span>
                            {formatVisitDate(visit.scheduledDate)}
                          </span>
                          <span>
                            <span className="material-symbols-outlined">schedule</span>
                            {formatVisitTime(visit.timeIn)} – {formatVisitTime(visit.timeOut)}
                          </span>
                        </div>
                      </div>
                    </div>
                    {status !== "COMPLETED" && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm manage-visit-complete"
                        disabled={savingVisit || !!completingVisitId}
                        onClick={() => void completeVisit(visit._id)}
                      >
                        {completingVisitId === visit._id ? "Saving…" : "Mark completed"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            !error && (
              <div className="manage-visits-empty">
                <span className="material-symbols-outlined">event_note</span>
                <strong>No visits scheduled</strong>
                <span>Schedule a visit to keep follow-up work organized.</span>
              </div>
            )
          )}

          {!showNewVisit && visits.length < 5 && !loading && !error && !savingVisit && !completingVisitId && (
            <button
              type="button"
              className="admin-btn admin-btn-primary manage-visits-add"
              onClick={() => {
                setError("");
                setShowNewVisit(true);
              }}
            >
              <span className="material-symbols-outlined">add</span>
              Schedule visit {nextVisitOrder}
            </button>
          )}

          {showNewVisit && (
            <form className="manage-visits-form" onSubmit={handleCreateVisit}>
              <div className="manage-visits-form-header">
                <div>
                  <span className="staff-slot-eyebrow">NEW FOLLOW-UP</span>
                  <h3>Visit {nextVisitOrder}</h3>
                </div>
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  disabled={savingVisit}
                  aria-label="Cancel new visit"
                  onClick={() => setShowNewVisit(false)}
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              {!bookingTechId && (
                <div className="manage-visits-field manage-visits-technician">
                  <label className="admin-label" htmlFor="visit-technician">Technician</label>
                  <select
                    id="visit-technician"
                    required
                    className="admin-input admin-select"
                    value={pickedTechId}
                    onChange={(event) => {
                      const picked = availableTechs.find((tech) => tech._id === event.target.value);
                      if (isFixxerStaff(picked)) {
                        setSlotForTechId(event.target.value);
                        return;
                      }
                      setPickedTechId(event.target.value);
                    }}
                  >
                    <option value="">
                      {assignableTechs.length ? "Select a technician" : "No available technicians"}
                    </option>
                    {assignableTechs.map((tech) => (
                      <option key={tech._id} value={tech._id}>
                        {tech.name || tech._id}
                        {isFixxerStaff(tech) ? " · Fixxer (choose a time)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="manage-visits-form-grid">
                <div className="manage-visits-field">
                  <label className="admin-label" htmlFor="visit-date">Date</label>
                  <input
                    id="visit-date"
                    required
                    type="date"
                    className="admin-input"
                    value={newVisit.scheduledDate}
                    onChange={(event) => setNewVisit((value) => ({ ...value, scheduledDate: event.target.value }))}
                  />
                </div>
                <div className="manage-visits-field">
                  <label className="admin-label" htmlFor="visit-description">Work description</label>
                  <input
                    id="visit-description"
                    required
                    maxLength={300}
                    className="admin-input"
                    placeholder="What needs to be done?"
                    value={newVisit.jobDescription}
                    onChange={(event) => setNewVisit((value) => ({ ...value, jobDescription: event.target.value }))}
                  />
                </div>
                <div className="manage-visits-field">
                  <label className="admin-label" htmlFor="visit-time-in">Start time</label>
                  <input
                    id="visit-time-in"
                    type="time"
                    className="admin-input"
                    value={newVisit.timeIn}
                    onChange={(event) => setNewVisit((value) => ({ ...value, timeIn: event.target.value }))}
                  />
                </div>
                <div className="manage-visits-field">
                  <label className="admin-label" htmlFor="visit-time-out">End time</label>
                  <input
                    id="visit-time-out"
                    type="time"
                    className="admin-input"
                    value={newVisit.timeOut}
                    onChange={(event) => setNewVisit((value) => ({ ...value, timeOut: event.target.value }))}
                  />
                </div>
              </div>
              <div className="manage-visits-form-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={savingVisit}
                  onClick={() => setShowNewVisit(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={savingVisit}>
                  {savingVisit ? "Scheduling…" : "Create visit"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
