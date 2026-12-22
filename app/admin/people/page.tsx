"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import {
  addDays,
  clock,
  dayTime,
  fromRupees,
  hasRole,
  hours,
  istDay,
  istMoment,
  words,
} from "@/app/lib/erp";
import {
  Act,
  Badge,
  DataTable,
  Notice,
  PageHead,
  Icon,
  IconAct,
  Loading,
  Tabs,
  num,
  useTab,
  useActions,
  useLoad,
  useTechnicians,
} from "../components/erp-ui";
import type { FormField, Technician } from "../components/erp-ui";

type Shift = {
  _id: string;
  technicianId: string;
  localDate: string;
  kind: "WORK" | "LEAVE";
  start: string;
  end: string;
  breaks?: { start: string; end: string }[];
};
type Attendance = {
  date: string;
  events: {
    _id: string;
    technicianId: string;
    type: string;
    capturedAt: string;
    review: string;
    reason?: string;
  }[];
  shifts: Shift[];
  availability: { technicianId: string; windows: { start: string; end: string }[] }[];
  timesheets: {
    _id: string;
    technicianId: string;
    minutesWorked: number;
    totalMinutes: number;
    status: "DRAFT" | "APPROVED" | "LOCKED";
    open?: boolean;
    corrections?: { reason: string; deltaMinutes: number }[];
  }[];
};
type PayRun = { rows: { technicianId: string; earnings: { total: number } }[] };

const span = (row: { start: string; end: string }) => `${clock(row.start)} to ${clock(row.end)}`;

export default function PeoplePage() {
  return (
    <Suspense fallback={<Loading />}>
      <People />
    </Suspense>
  );
}

const TABS = [
  { value: "day" as const, label: "Attendance" },
  { value: "week" as const, label: "Shifts and leave" },
];

function People() {
  const { user } = useAuth();
  const asked = useSearchParams().get("date");
  const [day, setDay] = useState(asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : istDay());
  const tab = useTab(TABS);
  const technicians = useTechnicians();
  const canEdit = hasRole(user, "SUPERVISOR");
  return (
    <div className="erp-stack">
      <PageHead
        title="Attendance and shifts"
        note="Who is working, the hours they did, and who is on leave."
      >
        <IconAct
          icon="chevron_left"
          label={tab === "day" ? "Day before" : "Week before"}
          onClick={() => setDay(addDays(day, tab === "day" ? -1 : -7))}
        />
        <input
          className="admin-input"
          style={{ width: "auto" }}
          type="date"
          aria-label="Day"
          value={day}
          onChange={(event) => event.target.value && setDay(event.target.value)}
        />
        <IconAct
          icon="chevron_right"
          label={tab === "day" ? "Next day" : "Next week"}
          onClick={() => setDay(addDays(day, tab === "day" ? 1 : 7))}
        />
        {day !== istDay() && <Act onClick={() => setDay(istDay())}>Today</Act>}
      </PageHead>
      <Tabs value={tab} tabs={TABS} />
      {tab === "day" ? (
        <Day day={day} technicians={technicians} canEdit={canEdit} />
      ) : (
        <Week from={day} technicians={technicians} canEdit={canEdit} />
      )}
    </div>
  );
}

function Day({
  day,
  technicians,
  canEdit,
}: {
  day: string;
  technicians: Technician[];
  canEdit: boolean;
}) {
  const { user } = useAuth();
  const load = useLoad<Attendance>(`admin/people/attendance?date=${day}`);
  const seesPay = hasRole(user, "SUPERVISOR", "BRANCH_OWNER");
  const pay = useLoad<PayRun>(seesPay ? `admin/people/pay-run-shadow?date=${day}` : null);
  const { ask, run, send, busy, ui } = useActions(load.reload);
  const data = load.data;
  const has = (id: string) =>
    !!data &&
    [...data.events, ...data.timesheets, ...data.shifts, ...data.availability].some(
      (r) => r.technicianId === id,
    );
  const list = technicians.filter(
    (t) => has(t._id) || (t.employmentType === "FIXXER_STAFF" && t.isActive !== false),
  );
  return (
    <>
      {ui}
      <DataTable
        load={load}
        empty="No technicians yet."
        head={[
          "Technician",
          "Plan",
          "Punches",
          "Hours",
          ...(seesPay ? [num("Earned that day")] : []),
          ...(canEdit ? [""] : []),
        ]}
        rows={
          data &&
          list.map((t) => {
            const shift = data.shifts.find((s) => s.technicianId === t._id);
            const free = data.availability.find((a) => a.technicianId === t._id);
            const events = data.events.filter((e) => e.technicianId === t._id);
            const sheet = data.timesheets.find((s) => s.technicianId === t._id);
            const row = [
              <strong key="name">{t.name}</strong>,
              shift
                ? shift.kind === "LEAVE"
                  ? "On leave"
                  : span(shift)
                : free
                  ? free.windows.length
                    ? `Free ${free.windows.map(span).join(", ")}`
                    : "Not available"
                  : "No shift set",
              events.length ? (
                <div className="erp-row" key="punches">
                  {events.map((e) => (
                    <div key={e._id} className="erp-chip" title={e.reason}>
                      <span
                        style={
                          e.review === "REJECTED" ? { textDecoration: "line-through" } : undefined
                        }
                      >
                        {clock(e.capturedAt)} {words(e.type)}
                      </span>
                      {e.review === "PENDING" && (
                        <span
                          className="erp-warn"
                          role="img"
                          aria-label="entered late"
                          title="Entered more than 10 minutes after it happened. Approving the hours accepts it."
                        >
                          <Icon name="history" />
                        </span>
                      )}
                      {canEdit && e.review !== "REJECTED" && sheet?.status !== "LOCKED" && (
                        <IconAct
                          icon="close"
                          label={`Reject ${clock(e.capturedAt)} ${words(e.type)}`}
                          onClick={() =>
                            ask({
                              title: "Reject this punch?",
                              note: `${t.name}, ${clock(e.capturedAt)} ${words(e.type)}. It stays on record but no longer counts.`,
                              fields: [{ name: "reason", label: "Reason", type: "textarea" }],
                              confirm: "Reject punch",
                              danger: true,
                              submit: (v) =>
                                send("PUT", `admin/people/clock-events/${e._id}/reject`, v),
                            })
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                "None"
              ),
              sheet ? (
                <div key="hours">
                  <strong>{hours(sheet.totalMinutes)}</strong> <Badge code={sheet.status} />
                  {sheet.open && <div className="erp-warn">Not clocked out yet</div>}
                  {sheet.corrections?.map((c, i) => (
                    <div className="erp-dim" key={i}>
                      {c.deltaMinutes > 0 ? "+" : ""}
                      {c.deltaMinutes} min: {c.reason}
                    </div>
                  ))}
                </div>
              ) : (
                "—"
              ),
            ];
            if (seesPay)
              row.push(
                fromRupees(pay.data?.rows.find((r) => r.technicianId === t._id)?.earnings.total),
              );
            if (canEdit)
              row.push(
                <div className="erp-row" key="actions">
                  <Act
                    onClick={() =>
                      ask({
                        title: `Add a punch for ${t.name}`,
                        fields: [
                          {
                            name: "type",
                            label: "What happened",
                            type: "select",
                            options: [
                              { value: "IN", label: "Started work" },
                              { value: "OUT", label: "Finished work" },
                              { value: "BREAK_START", label: "Break started" },
                              { value: "BREAK_END", label: "Break ended" },
                            ],
                          },
                          { name: "time", label: `Time on ${dayTime(day)}`, type: "time" },
                          { name: "reason", label: "Reason", initial: "Entered by office" },
                        ],
                        confirm: "Add punch",
                        done: "Punch added.",
                        submit: (v, key) =>
                          send("POST", "admin/people/clock-events", {
                            eventId: key,
                            technicianId: t._id,
                            type: v.type,
                            capturedAt: istMoment(day, v.time),
                            reason: v.reason,
                          }),
                      })
                    }
                  >
                    Add punch
                  </Act>
                  {sheet && (
                    <Act
                      onClick={() =>
                        ask({
                          title: `Correct hours for ${t.name}`,
                          note:
                            sheet.status === "LOCKED"
                              ? "This day is locked. The correction is added for the next pay run."
                              : "The hours go back for approval.",
                          fields: [
                            {
                              name: "deltaMinutes",
                              label: "Minutes to add (use a minus to take off)",
                              type: "number",
                              min: -1440,
                              max: 1440,
                            },
                            { name: "reason", label: "Reason", type: "textarea" },
                          ],
                          confirm: "Save correction",
                          submit: (v) =>
                            send("PUT", `admin/people/timesheets/${sheet._id}/correct`, {
                              deltaMinutes: Number(v.deltaMinutes),
                              reason: v.reason,
                            }),
                        })
                      }
                    >
                      Correct
                    </Act>
                  )}
                  {sheet?.status === "DRAFT" && !sheet.open && (
                    <Act
                      main
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => send("PUT", `admin/people/timesheets/${sheet._id}/approve`),
                          "Hours approved.",
                        )
                      }
                    >
                      Approve hours
                    </Act>
                  )}
                  {sheet?.status === "APPROVED" && (
                    <Act
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => send("PUT", `admin/people/timesheets/${sheet._id}/lock`),
                          "Day locked.",
                        )
                      }
                    >
                      Lock
                    </Act>
                  )}
                </div>,
              );
            return { key: t._id, cells: row };
          })
        }
      />
    </>
  );
}

const SHIFT_FIELDS: FormField[] = [
  {
    name: "kind",
    label: "Plan",
    type: "select",
    options: [
      { value: "WORK", label: "Working" },
      { value: "LEAVE", label: "On leave" },
    ],
  },
  {
    name: "start",
    label: "Starts",
    type: "time",
    initial: "09:00",
    show: (v) => v.kind === "WORK",
  },
  { name: "end", label: "Ends", type: "time", initial: "18:00", show: (v) => v.kind === "WORK" },
  {
    name: "breakStart",
    label: "Break starts",
    type: "time",
    optional: true,
    show: (v) => v.kind === "WORK",
  },
  {
    name: "breakEnd",
    label: "Break ends",
    type: "time",
    optional: true,
    show: (v) => v.kind === "WORK",
  },
  {
    name: "days",
    label: "Number of days",
    type: "number",
    initial: "1",
    min: 1,
    max: 14,
    hint: "Repeats the same plan on the days that follow.",
  },
];

function Week({
  from,
  technicians,
  canEdit,
}: {
  from: string;
  technicians: Technician[];
  canEdit: boolean;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const load = useLoad<Shift[]>(`admin/people/shifts?from=${from}&to=${days[6]}`);
  const { ask, send, ui } = useActions(load.reload);
  const [toMove, setToMove] = useState<{ _id: string; scheduledStart: string }[]>([]);
  const staff = technicians.filter(
    (t) => t.employmentType === "FIXXER_STAFF" && t.isActive !== false,
  );
  return (
    <>
      {ui}
      {toMove.length > 0 && (
        <Notice bad>
          {toMove.length} booked job(s) now fall outside the shift. Move them on the schedule:{" "}
          {toMove.map((job) => (
            <a
              key={job._id}
              href={`/admin/schedule?booking=${job._id}&date=${istDay(job.scheduledStart)}`}
              style={{ marginRight: 8, textDecoration: "underline" }}
            >
              #{job._id.slice(-6).toUpperCase()}
            </a>
          ))}
        </Notice>
      )}
      <DataTable
        load={load}
        empty="No Fixxer staff yet."
        head={[
          "Technician",
          ...days.map((d) =>
            new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", {
              timeZone: "UTC",
              weekday: "short",
              day: "numeric",
              month: "short",
            }),
          ),
        ]}
        rows={
          load.data &&
          staff.map((t) => ({
            key: t._id,
            cells: [
              <strong key="name">{t.name}</strong>,
              ...days.map((day) => {
                const shift = load.data!.find(
                  (s) => s.technicianId === t._id && s.localDate === day,
                );
                const text = shift ? (shift.kind === "LEAVE" ? "Leave" : span(shift)) : "Not set";
                if (!canEdit) return text;
                return (
                  <button
                    key={day}
                    type="button"
                    className={`erp-shift ${shift ? (shift.kind === "LEAVE" ? "erp-shift-leave" : "erp-shift-work") : ""}`}
                    aria-label={`${t.name}, ${day}: ${text}. Change`}
                    onClick={() =>
                      ask({
                        title: `${t.name}, from ${dayTime(day)}`,
                        note: "This replaces the plan for the day. Booked jobs are listed, never moved.",
                        fields: SHIFT_FIELDS,
                        confirm: "Save plan",
                        submit: async (v) => {
                          if (!!v.breakStart !== !!v.breakEnd)
                            throw new Error("Give both the start and the end of the break.");
                          const jobs: typeof toMove = [];
                          for (let i = 0; i < Number(v.days); i += 1) {
                            const localDate = addDays(day, i);
                            const saved = await send<{ jobsToMove: typeof toMove }>(
                              "PUT",
                              "admin/people/shifts",
                              {
                                technicianId: t._id,
                                localDate,
                                kind: v.kind,
                                ...(v.kind === "WORK" && {
                                  start: istMoment(localDate, v.start),
                                  end: istMoment(localDate, v.end),
                                  breaks: v.breakStart
                                    ? [
                                        {
                                          start: istMoment(localDate, v.breakStart),
                                          end: istMoment(localDate, v.breakEnd),
                                        },
                                      ]
                                    : [],
                                }),
                              },
                            );
                            jobs.push(...saved.jobsToMove);
                          }
                          setToMove(jobs);
                        },
                      })
                    }
                  >
                    {text}
                  </button>
                );
              }),
            ],
          }))
        }
      />
    </>
  );
}
