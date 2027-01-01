"use client";

import { useEffect, useMemo, useState } from "react";
import { API_URL } from "@/app/config";
import {
  PREFERRED_SLOT_START,
  SlotConflict,
  formatIstRange,
  formatIstTime,
  isFixxerStaff,
  isOutsideWorkingHours,
  isRunningJob,
  istDateKey,
  istTimeValue,
  parseSlotConflict,
  slotFromInput,
  validateSlotInput,
} from "@/app/lib/admin-schedule";

type Tech = {
  _id: string;
  name: string;
  employmentType?: string | null;
  isActive?: boolean;
  availabilityStatus?: string | null;
};

export type StaffSlotBooking = {
  _id: string;
  status?: string;
  preferredVisitDate?: string | null;
  preferredVisitSlot?: string | null;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  technicianId?: string | { _id: string; name?: string } | null;
  serviceId?: { name?: string } | string | null;
  addressData?: { text?: string; zip?: string } | null;
};

type Props = {
  token: string | null;
  booking: StaffSlotBooking;
  technicians: Tech[];
  /** assign: pick technician + slot. reschedule: re-time (or extend, if running) the current staff job. */
  mode: "assign" | "reschedule";
  initialTechnicianId?: string;
  /** Pre-fill the slot from a drag-drop on the board (overrides the booking-derived defaults). */
  initialDate?: string;
  initialStart?: string;
  initialDuration?: string;
  onClose: () => void;
  onDone: () => void;
};

function errorMessage(data: unknown, fallback: string): string {
  const body = data && typeof data === "object" ? (data as { message?: unknown }) : null;
  if (typeof body?.message === "string") return body.message;
  if (Array.isArray(body?.message)) return body.message.map(String).join(", ");
  return fallback;
}

type SlotCheckData = {
  conflicts?: { start: string; end: string }[];
  technicianUnavailable?: boolean;
  outsideWorkingHours?: boolean;
  nextFreeStart?: string | null;
  freeTechnicians?: { _id: string; name: string }[];
};

/** R7 dry-run: later jobs that would move if this slot is saved. */
type ChangePreview = {
  live?: boolean;
  proposed?: { start: string; end: string };
  autoShiftedHours?: number;
  outsideWorkingHours?: boolean;
  cascades?: {
    bookingId: string;
    from: { start: string; end: string };
    to: { start: string; end: string };
  }[];
  overflow?: string[];
  customersToNotify?: string[];
};

/** Admin-facing text for a clash-check result (busy / off duty / outside hours). */
function describeCheck(data: {
  conflicts?: { start: string; end: string }[];
  technicianUnavailable?: boolean;
  outsideWorkingHours?: boolean;
  nextFreeStart?: string | null;
}): string {
  if (data.technicianUnavailable) return "Technician is marked off duty.";
  const parts: string[] = [];
  if (data.conflicts?.length) {
    parts.push(`Busy ${data.conflicts.map((c) => formatIstRange(c.start, c.end)).join(", ")}.`);
    if (data.nextFreeStart) parts.push(`Free from ${formatIstTime(data.nextFreeStart)}.`);
  }
  if (data.outsideWorkingHours) parts.push("Outside working hours (8 AM – 9 PM).");
  return parts.join(" ");
}

/**
 * Schedule or edit a Fixxer-staff time slot. Overlaps move the edited booking forward
 * in whole-hour steps; off-duty and outside-hours still require an explained override.
 */
export default function StaffSlotModal({
  token,
  booking,
  technicians,
  mode,
  initialTechnicianId,
  initialDate,
  initialStart,
  initialDuration,
  onClose,
  onDone,
}: Props) {
  const running = mode === "reschedule" && isRunningJob(booking.status);
  // A running job keeps its start — unless it never had a slot (set one now).
  const lockStart = running && !!booking.scheduledStart;
  const staff = useMemo(
    () => technicians.filter((t) => isFixxerStaff(t) && t.isActive !== false),
    [technicians],
  );
  const currentTechId =
    typeof booking.technicianId === "object" && booking.technicianId
      ? booking.technicianId._id
      : (booking.technicianId as string) || "";
  const currentTechnician = technicians.find((tech) => tech._id === currentTechId);
  const defaultTechnicianId =
    initialTechnicianId || (isFixxerStaff(currentTechnician) ? currentTechId : "");

  const [technicianId, setTechnicianId] = useState(defaultTechnicianId);
  const [date, setDate] = useState(
    initialDate ||
      (booking.scheduledStart
        ? istDateKey(booking.scheduledStart)
        : booking.preferredVisitDate && booking.preferredVisitDate >= istDateKey()
          ? booking.preferredVisitDate
          : istDateKey()),
  );
  const [start, setStart] = useState(
    initialStart ||
      (booking.scheduledStart
        ? istTimeValue(booking.scheduledStart)
        : (booking.preferredVisitSlot && PREFERRED_SLOT_START[booking.preferredVisitSlot]) || ""),
  );
  const [duration, setDuration] = useState<string>(
    initialDuration ??
      (booking.scheduledStart && booking.scheduledEnd
        ? String(
            Math.round(
              (new Date(booking.scheduledEnd).getTime() -
                new Date(booking.scheduledStart).getTime()) /
                60_000,
            ),
          )
        : ""),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [conflictState, setConflictState] = useState<{ key: string; value: SlotConflict } | null>(
    null,
  );
  const [previewState, setPreviewState] = useState<{
    key: string;
    value: SlotConflict | "free" | null;
  } | null>(null);
  const [cascadePreview, setCascadePreview] = useState<{
    key: string;
    value: ChangePreview | null;
    error?: string;
  } | null>(null);
  const [overrideState, setOverrideState] = useState<{
    key: string;
    open: boolean;
    reason: string;
  } | null>(null);

  const inputError = validateSlotInput(
    { date, start, durationMinutes: duration },
    { runningJob: running },
  );
  const outsideHours = !inputError && isOutsideWorkingHours({ start, durationMinutes: duration });
  const slotKey = [booking._id, mode, technicianId, date, start, duration].join("|");
  const conflict = conflictState?.key === slotKey ? conflictState.value : null;
  const preview = previewState?.key === slotKey ? previewState.value : null;
  const changePreview = cascadePreview?.key === slotKey ? cascadePreview.value : null;
  const changePreviewError = cascadePreview?.key === slotKey ? cascadePreview.error : undefined;
  const overrideOpen = overrideState?.key === slotKey && overrideState.open;
  const overrideReason = overrideState?.key === slotKey ? overrideState.reason : "";
  const runningPreview =
    running && outsideHours
      ? parseSlotConflict(409, {
          code: "SLOT_CONFLICT",
          message: describeCheck({ outsideWorkingHours: true }),
          outsideWorkingHours: true,
        })
      : null;
  const techName = (id: string) => technicians.find((t) => t._id === id)?.name || "Technician";

  // Live clash preview while the admin edits (no write). A running job only extends,
  // so only the working-hours warning applies to it.
  useEffect(() => {
    if (!token || !technicianId || inputError || running) return;
    const slot = slotFromInput({ date, start, durationMinutes: duration });
    const key = slotKey;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({
          technicianId,
          start: slot.scheduledStart,
          end: slot.scheduledEnd,
          excludeBookingId: booking._id,
        });
        const res = await fetch(`${API_URL}/admin/schedule/check?${qs}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: ctrl.signal,
        });
        if (!res.ok) {
          setPreviewState({ key, value: null });
          return;
        }
        const data = (await res.json()) as SlotCheckData;
        const clash =
          !!data.conflicts?.length || data.technicianUnavailable || data.outsideWorkingHours;
        const value = clash
          ? parseSlotConflict(409, { ...data, code: "SLOT_CONFLICT", message: describeCheck(data) })
          : "free";
        setPreviewState({ key, value });
      } catch {
        /* aborted or offline — submit still checks */
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [token, technicianId, date, start, duration, inputError, running, slotKey, booking._id]);

  // R7 change-preview: which later jobs would move (read-only; assign uses schedule/check).
  useEffect(() => {
    if (!token || mode !== "reschedule" || inputError) {
      return;
    }
    const slot = slotFromInput({ date, start, durationMinutes: duration });
    const key = slotKey;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({
          bookingId: booking._id,
          newStart: slot.scheduledStart,
          newEnd: slot.scheduledEnd,
        });
        const res = await fetch(`${API_URL}/erp/change-preview?${qs}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: ctrl.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setCascadePreview({
            key,
            value: null,
            error: errorMessage(data, "Could not preview schedule changes."),
          });
          return;
        }
        setCascadePreview({ key, value: data as ChangePreview });
      } catch {
        /* aborted or offline */
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [token, mode, date, start, duration, inputError, slotKey, booking._id]);

  const submit = async (opts: { technicianId?: string; override?: boolean } = {}) => {
    if (!token) return;
    const techId = opts.technicianId || technicianId;
    if (!techId) return setError("Pick a technician");
    if (inputError) return setError(inputError);
    if (opts.override && !overrideReason.trim())
      return setError("Give a reason to go ahead anyway");
    const requestKey = [booking._id, mode, techId, date, start, duration].join("|");
    if (techId !== technicianId) setTechnicianId(techId);

    setSubmitting(true);
    setError("");
    try {
      const slot = slotFromInput({ date, start, durationMinutes: duration });
      const body = mode === "assign" ? { technicianId: techId, ...slot } : { ...slot };
      const res = await fetch(
        `${API_URL}/admin/bookings/${booking._id}/${mode === "assign" ? "assign" : "slot"}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            ...body,
            ...(opts.override ? { override: true, reason: overrideReason.trim() } : {}),
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      const clash = parseSlotConflict(res.status, data);
      if (clash) {
        setConflictState({
          key: requestKey,
          value: { ...clash, message: describeCheck(clash) || clash.message },
        });
        return;
      }
      if (!res.ok) throw new Error(errorMessage(data, "Could not schedule the technician."));
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not schedule the technician.");
    } finally {
      setSubmitting(false);
    }
  };

  const shown = conflict || (preview !== "free" ? preview : null) || runningPreview;
  const hasOverlap = !!shown?.conflicts.length;
  const willAutoShift = hasOverlap && !!shown?.nextFreeStart && !running;
  const cannotScheduleToday = hasOverlap && !shown?.nextFreeStart;
  const suggestedTimeOutsideHours =
    !!shown?.nextFreeStart &&
    isOutsideWorkingHours({ start: istTimeValue(shown.nextFreeStart), durationMinutes: duration });
  const requiresReason =
    !!shown &&
    ((!hasOverlap && (shown.technicianUnavailable || shown.outsideWorkingHours)) ||
      (willAutoShift && suggestedTimeOutsideHours));
  const onlyHours =
    !!shown &&
    (shown.outsideWorkingHours || suggestedTimeOutsideHours) &&
    !shown.technicianUnavailable;
  const serviceName = typeof booking.serviceId === "object" ? booking.serviceId?.name : "";
  const title =
    mode === "assign"
      ? "Schedule Fixxer technician"
      : running
        ? "Extend running job"
        : "Edit schedule";

  return (
    <div className="admin-modal-overlay" onClick={() => !submitting && onClose()}>
      <div className="admin-modal staff-slot-modal" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-header staff-slot-header">
          <div className="staff-slot-heading">
            <span className="material-symbols-outlined staff-slot-icon">
              {running ? "more_time" : "event_available"}
            </span>
            <div>
              <span className="staff-slot-eyebrow">
                {mode === "assign" ? "NEW ASSIGNMENT" : running ? "LIVE JOB" : "SCHEDULE"}
              </span>
              <h2>{title}</h2>
              <p>
                {running
                  ? "Keep the start time and update the planned finish."
                  : "Choose a technician and a clear time slot."}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-ghost admin-btn-sm"
            disabled={submitting}
            onClick={onClose}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="admin-modal-body staff-slot-body">
          <div className="staff-slot-summary">
            <span className="staff-slot-eyebrow">BOOKING</span>
            <strong>{serviceName || "Service booking"}</strong>
            {booking.addressData?.text && <span>{booking.addressData.text}</span>}
            {booking.preferredVisitDate && (
              <span>
                Customer preference: {booking.preferredVisitDate}
                {booking.preferredVisitSlot ? ` · ${booking.preferredVisitSlot.toLowerCase()}` : ""}
              </span>
            )}
          </div>

          {mode === "assign" && (
            <div className="staff-slot-field">
              <label className="admin-label" htmlFor="staff-slot-technician">
                Technician
              </label>
              <select
                id="staff-slot-technician"
                className="admin-input admin-select"
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
              >
                <option value="">Select a Fixxer technician</option>
                {staff.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                    {t.availabilityStatus === "UNAVAILABLE" ? " (Off duty)" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="staff-slot-fields">
            <div className="staff-slot-field">
              <label className="admin-label" htmlFor="staff-slot-date">
                Date
              </label>
              <input
                id="staff-slot-date"
                type="date"
                className="admin-input"
                min={running ? undefined : istDateKey()}
                disabled={lockStart}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="staff-slot-field">
              <label className="admin-label" htmlFor="staff-slot-start">
                Start time
              </label>
              <input
                id="staff-slot-start"
                type="time"
                className="admin-input"
                step={900}
                disabled={lockStart}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div className="staff-slot-field">
              <label className="admin-label" htmlFor="staff-slot-duration">
                {running ? "Total duration" : "Duration"}
              </label>
              <input
                id="staff-slot-duration"
                type="number"
                className="admin-input"
                min={1}
                step={15}
                placeholder="Minutes"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
              <span className="staff-slot-field-hint">Enter minutes, e.g. 90</span>
            </div>
          </div>
          <p className="staff-slot-help">
            {running
              ? "The job keeps its start time. Later scheduled jobs that overlap the extension move forward by whole hours."
              : "Working hours are 8 AM–9 PM. If the requested slot is busy, this booking moves forward by whole hours; existing bookings stay in place."}
          </p>

          {mode === "reschedule" && changePreview && (
            <div className="staff-slot-feedback staff-slot-feedback-shift" role="status">
              <span className="material-symbols-outlined">preview</span>
              <div className="staff-slot-feedback-content">
                <div>
                  <strong>Change preview</strong>
                  {changePreview.proposed?.start && changePreview.proposed?.end ? (
                    <span>
                      {" "}
                      · lands at{" "}
                      {formatIstRange(changePreview.proposed.start, changePreview.proposed.end)}
                      {(changePreview.autoShiftedHours ?? 0) > 0
                        ? ` (shifted +${changePreview.autoShiftedHours}h)`
                        : ""}
                    </span>
                  ) : null}
                </div>
                {(changePreview.cascades?.length ?? 0) === 0 &&
                (changePreview.overflow?.length ?? 0) === 0 ? (
                  <div>No later jobs would move.</div>
                ) : (
                  <>
                    {(changePreview.cascades ?? []).map((c) => (
                      <div key={c.bookingId}>
                        Later job …{c.bookingId.slice(-6).toUpperCase()}:{" "}
                        {formatIstRange(c.from.start, c.from.end)} →{" "}
                        <strong>{formatIstRange(c.to.start, c.to.end)}</strong>
                      </div>
                    ))}
                    {(changePreview.overflow ?? []).map((id) => (
                      <div key={id}>
                        …{id.slice(-6).toUpperCase()} would overflow past 9 PM (shown on the board).
                      </div>
                    ))}
                  </>
                )}
                {(changePreview.customersToNotify?.length ?? 0) > 1 ? (
                  <div className="staff-slot-feedback-note">
                    {changePreview.customersToNotify!.length} customers would need an update.
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {mode === "reschedule" && changePreviewError && !changePreview && (
            <p role="status" className="staff-slot-help">
              Preview unavailable: {changePreviewError}
            </p>
          )}

          {preview === "free" && !conflict && technicianId && (
            <div className="staff-slot-feedback staff-slot-feedback-success" role="status">
              <span className="material-symbols-outlined">check_circle</span>
              <div>
                <strong>{techName(technicianId)} is available</strong>
                <span>The selected time has no scheduling conflict.</span>
              </div>
            </div>
          )}

          {shown && technicianId && (
            <div
              className={`staff-slot-feedback ${willAutoShift ? "staff-slot-feedback-shift" : "staff-slot-feedback-warning"}`}
              role="alert"
            >
              <span className="material-symbols-outlined">
                {willAutoShift ? "schedule" : "info"}
              </span>
              <div className="staff-slot-feedback-content">
                <div>
                  <strong>{techName(technicianId)}</strong>: {shown.message}
                </div>
                {willAutoShift && (
                  <div>
                    This booking will automatically move to{" "}
                    <strong>{formatIstTime(shown.nextFreeStart!)}</strong>. The existing booking
                    will not move.
                    {suggestedTimeOutsideHours && (
                      <span className="staff-slot-feedback-note">
                        {" "}
                        The suggested time is outside working hours and needs a reason to confirm.
                      </span>
                    )}
                  </div>
                )}
                {cannotScheduleToday && (
                  <div>
                    There is no open slot left for this technician today. Choose another date or
                    technician.
                  </div>
                )}
                <div className="staff-slot-feedback-actions">
                  {shown.nextFreeStart && !running && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      disabled={submitting}
                      onClick={() => {
                        setDate(istDateKey(shown.nextFreeStart!));
                        setStart(istTimeValue(shown.nextFreeStart!));
                      }}
                    >
                      Set start to {formatIstTime(shown.nextFreeStart)}
                    </button>
                  )}
                  {mode === "assign" &&
                    shown.freeTechnicians.map((t) => (
                      <button
                        key={t._id}
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        disabled={submitting}
                        onClick={() =>
                          conflict ? submit({ technicianId: t._id }) : setTechnicianId(t._id)
                        }
                      >
                        {conflict ? `Assign ${t.name} instead` : `${t.name} is free`}
                      </button>
                    ))}
                  {requiresReason && !overrideOpen && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      disabled={submitting}
                      onClick={() => setOverrideState({ key: slotKey, open: true, reason: "" })}
                    >
                      {willAutoShift
                        ? "Confirm suggested time outside working hours"
                        : onlyHours
                          ? "Go ahead outside working hours"
                          : mode === "assign"
                            ? `Assign ${techName(technicianId)} anyway`
                            : "Keep this time anyway"}
                    </button>
                  )}
                </div>
                {overrideOpen && (
                  <div className="staff-slot-override">
                    <textarea
                      className="admin-input"
                      rows={2}
                      placeholder="Reason (saved in history)"
                      value={overrideReason}
                      onChange={(e) =>
                        setOverrideState({ key: slotKey, open: true, reason: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary admin-btn-sm"
                      disabled={submitting || !overrideReason.trim()}
                      onClick={() => submit({ override: true })}
                    >
                      Confirm anyway
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {(error || (inputError && start && duration)) && (
            <p role="alert" className="staff-slot-error">
              {error || inputError}
            </p>
          )}
        </div>

        <div className="admin-modal-footer">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={
              submitting ||
              !technicianId ||
              !!inputError ||
              cannotScheduleToday ||
              (requiresReason && overrideOpen)
            }
            onClick={() =>
              requiresReason ? setOverrideState({ key: slotKey, open: true, reason: "" }) : submit()
            }
          >
            {submitting
              ? "Saving…"
              : requiresReason
                ? "Add reason to continue"
                : willAutoShift
                  ? `Schedule at ${formatIstTime(shown!.nextFreeStart!)}`
                  : mode === "assign"
                    ? "Schedule booking"
                    : running
                      ? "Save extension"
                      : "Save schedule"}
          </button>
        </div>
      </div>
    </div>
  );
}
