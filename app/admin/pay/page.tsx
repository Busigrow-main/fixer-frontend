"use client";

import { useState } from "react";
import type { DragEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";
import {
  addDays,
  dayTime,
  fromRupees,
  hours,
  istDay,
  refId,
  refName,
  shortId,
  when,
  words,
} from "@/app/lib/erp";
import {
  Act,
  Badge,
  Cards,
  DataTable,
  Loading,
  Notice,
  PageHead,
  Tabs,
  num,
  readDragData,
  setDragData,
  useTab,
  technicianOptions,
  useActions,
  useLoad,
  useTechnicians,
} from "../components/erp-ui";

type Person = { _id: string; name: string; phone?: string };
type Terms = {
  _id: string;
  technicianId: Person;
  mode: "PER_JOB" | "MONTHLY" | "HOURLY" | "MONTHLY_PLUS_JOB";
  monthlyAmount?: number;
  hourlyRate?: number;
  effectiveFrom: string;
  status: "DRAFT" | "ACTIVE" | "REJECTED";
};
type PayRequest = {
  _id: string;
  technicianId: Person;
  earningId?: { amount: number; type: string; description?: string } | null;
  bookingId?: string;
  forMonth?: string;
  amount?: number;
  reason: string;
  raisedByRole: string;
  status: "OPEN" | "APPROVED" | "REJECTED";
  decisionNote?: string;
  createdAt: string;
};
type RateCard = {
  _id: string;
  version: number;
  appliesTo: "ALL" | "PARTNER" | "FIXXER_STAFF";
  labourPercent: number;
  partsPercent: number;
  effectiveFrom: string;
  status: "DRAFT" | "ACTIVE" | "REJECTED";
  note?: string;
};
type Statement = {
  lines: {
    _id: string;
    type: string;
    description?: string;
    amount: number;
    earnedAt: string;
    bookingId?: string;
    settlementStatus: string | null;
    paid: boolean;
    disputed: boolean;
  }[];
  total: number;
  notYetPaid: number;
  settlements: { _id: string; settlementDate: string; netPayable: number; status: string }[];
  timesheets: { minutesWorked: number; corrections?: { deltaMinutes: number }[] }[];
  openRequests: unknown[];
};

const MODES = [
  { value: "PER_JOB", label: "Per job" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "HOURLY", label: "By the hour" },
  { value: "MONTHLY_PLUS_JOB", label: "Monthly plus per job" },
];
const APPLIES = [
  { value: "ALL", label: "Everyone" },
  { value: "PARTNER", label: "Partners" },
  { value: "FIXXER_STAFF", label: "Fixxer staff" },
];
const labelIn = (list: { value: string; label: string }[], value: string) =>
  list.find((item) => item.value === value)?.label ?? value;
const payText = (t: Terms) =>
  `${labelIn(MODES, t.mode)}${t.monthlyAmount ? `, ${fromRupees(t.monthlyAmount)} a month` : ""}${t.hourlyRate ? `, ${fromRupees(t.hourlyRate)} an hour` : ""}`;

const TABS = [
  { value: "requests" as const, label: "Pay requests" },
  { value: "terms" as const, label: "Pay types" },
  { value: "rates" as const, label: "Job rates" },
  { value: "statement" as const, label: "Statement" },
];
export default function PayPage() {
  const tab = useTab(TABS);
  return (
    <div className="erp-stack">
      <PageHead
        title="Pay"
        note="How each technician is paid, corrections, and statements. A second person approves every change."
      />
      <Tabs value={tab} tabs={TABS} />
      {tab === "requests" && <Requests />}
      {tab === "terms" && <TermsTab />}
      {tab === "rates" && <Rates />}
      {tab === "statement" && <StatementTab />}
    </div>
  );
}

function Requests() {
  const load = useLoad<PayRequest[]>("admin/pay/requests");
  const technicians = useTechnicians();
  const { ask, send, ui } = useActions(load.reload);
  const [month, setMonth] = useState<{
    proposed: { technicianId: string; amount: number }[];
    skipped: { technicianId: string; reason: string }[];
  } | null>(null);
  const [drag, setDrag] = useState<PayRequest | null>(null);
  const [over, setOver] = useState<"APPROVED" | "REJECTED" | null>(null);
  const nameOf = (id: string) => technicians.find((t) => t._id === id)?.name ?? shortId(id);
  const thisMonth = istDay().slice(0, 7);
  const lastMonth = addDays(`${thisMonth}-01`, -1).slice(0, 7);

  const setAmount = (r: PayRequest, note?: string) =>
    ask({
      title: "Set the amount",
      note: note ?? "The person who sets the amount cannot approve it.",
      fields: [
        {
          name: "amount",
          label: "Amount (₹)",
          type: "number",
          step: "0.01",
          min: -100000,
          max: 100000,
          initial: r.amount == null ? "" : String(r.amount),
        },
      ],
      confirm: "Save amount",
      submit: (v) =>
        send("PUT", `admin/pay/requests/${r._id}/amount`, { amount: Number(v.amount) }),
    });
  const approveReq = (r: PayRequest) =>
    r.amount == null
      ? setAmount(r, "Set an amount before this can be approved, then drag it across again.")
      : ask(
          decide(
            `Pay ${fromRupees(r.amount)} to ${refName(r.technicianId)}?`,
            `admin/pay/requests/${r._id}/decide`,
            true,
            send,
          ),
        );
  const rejectReq = (r: PayRequest) =>
    ask(decide("Reject this request?", `admin/pay/requests/${r._id}/decide`, false, send));

  const all = load.data ?? [];
  const byStatus = (s: string) => all.filter((r) => r.status === s);
  const dropTo = (e: DragEvent, target: "APPROVED" | "REJECTED") => {
    e.preventDefault();
    setOver(null);
    setDrag(null);
    const picked = readDragData<{ _id: string }>(e);
    const r = all.find((x) => x._id === picked?._id);
    if (!r || r.status !== "OPEN") return;
    if (target === "APPROVED") approveReq(r);
    else rejectReq(r);
  };

  const card = (r: PayRequest) => (
    <div
      key={r._id}
      className={`erp-card${r.status === "OPEN" ? " erp-card-draggable" : ""}${drag?._id === r._id ? " erp-card-dragging" : ""}`}
      draggable={r.status === "OPEN"}
      onDragStart={
        r.status === "OPEN" ? (e) => (setDragData(e, { _id: r._id }), setDrag(r)) : undefined
      }
      onDragEnd={() => {
        setDrag(null);
        setOver(null);
      }}
    >
      <div className="erp-card-head">
        <strong>{refName(r.technicianId)}</strong>
        <span className="erp-card-amount">
          {r.amount == null ? "Amount not set" : fromRupees(r.amount)}
        </span>
      </div>
      <div className="erp-card-body">{r.reason}</div>
      {r.earningId && (
        <div className="erp-dim">
          About:{" "}
          {r.earningId.description?.replace(/ for [0-9a-f]{24}$/, "") || words(r.earningId.type)}{" "}
          {fromRupees(r.earningId.amount)}
        </div>
      )}
      {r.bookingId && (
        <Link href={`/admin/bookings/${r.bookingId}`} className="erp-dim">
          {shortId(r.bookingId)}
        </Link>
      )}
      <div className="erp-card-foot">
        <span className="erp-dim">{when(r.createdAt)}</span>
        {r.status === "OPEN" ? (
          <div className="erp-row">
            <Act onClick={() => setAmount(r)}>
              {r.amount == null ? "Set amount" : "Change amount"}
            </Act>
            {r.amount != null && (
              <Act main onClick={() => approveReq(r)}>
                Approve
              </Act>
            )}
            <Act onClick={() => rejectReq(r)}>Reject</Act>
          </div>
        ) : (
          r.decisionNote && <span className="erp-dim">{r.decisionNote}</span>
        )}
      </div>
    </div>
  );

  const dropCol = (target: "APPROVED" | "REJECTED", title: string) => (
    <section
      className={`erp-kanban-col${over === target ? " erp-kanban-col-over" : ""}${drag ? " erp-kanban-col-armed" : ""}`}
      onDragOver={(e) => {
        if (!drag) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(target);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
      }}
      onDrop={(e) => dropTo(e, target)}
    >
      <header className="erp-kanban-head">
        <h3>{title}</h3>
        <span className="erp-kanban-count">{byStatus(target).length}</span>
      </header>
      {drag && (
        <div className="erp-kanban-hint">
          Drop to {target === "APPROVED" ? "approve" : "reject"}
        </div>
      )}
      <div className="erp-kanban-cards">
        {byStatus(target).length === 0 ? (
          <p className="erp-dim">None.</p>
        ) : (
          byStatus(target).map(card)
        )}
      </div>
    </section>
  );

  return (
    <>
      {ui}
      <div className="erp-row erp-between">
        <p className="erp-dim">
          Drag a request from <strong>To decide</strong> onto Approved or Rejected. Approving needs
          an amount and a second person.
        </p>
        <div className="erp-row">
          <Act
            onClick={() =>
              ask({
                title: "Propose pay for a finished month",
                note: "Works out monthly and hourly pay. Each amount waits here for a second person. Running it twice proposes nobody twice.",
                fields: [{ name: "month", label: "Month", type: "month", initial: lastMonth }],
                confirm: "Work out pay",
                done: "Pay worked out. Check the amounts below.",
                submit: async (v) => setMonth(await send("POST", "admin/pay/month", v)),
              })
            }
          >
            Work out monthly pay
          </Act>
          <Act
            main
            onClick={() =>
              ask({
                title: "Add a pay correction",
                note: "Use this for a bonus, a deduction, or a technician’s opening balance.",
                fields: [
                  {
                    name: "technicianId",
                    label: "Technician",
                    type: "select",
                    options: technicianOptions(technicians),
                  },
                  {
                    name: "amount",
                    label: "Amount (₹)",
                    type: "number",
                    step: "0.01",
                    min: -100000,
                    max: 100000,
                    hint: "Use a minus to take money off.",
                  },
                  { name: "reason", label: "Reason", type: "textarea" },
                ],
                confirm: "Send for approval",
                done: "Sent. Someone else must approve it.",
                submit: (v, key) =>
                  send("POST", "admin/pay/requests", { ...v, amount: Number(v.amount), key }),
              })
            }
          >
            Add correction
          </Act>
        </div>
      </div>
      {month && (
        <div className="erp-panel" style={{ gap: 4 }}>
          <strong>
            {month.proposed.length} proposed, {month.skipped.length} skipped
          </strong>
          {month.skipped.map((row) => (
            <div className="erp-dim" key={row.technicianId}>
              {nameOf(row.technicianId)}: {row.reason}
            </div>
          ))}
        </div>
      )}
      <div className="erp-kanban">
        <section className="erp-kanban-col">
          <header className="erp-kanban-head">
            <h3>To decide</h3>
            <span className="erp-kanban-count">{byStatus("OPEN").length}</span>
          </header>
          <div className="erp-kanban-cards">
            {load.loading && !load.data ? (
              <Loading />
            ) : byStatus("OPEN").length === 0 ? (
              <p className="erp-dim">Nothing waiting for a decision.</p>
            ) : (
              byStatus("OPEN").map(card)
            )}
          </div>
        </section>
        {dropCol("APPROVED", "Approved")}
        {dropCol("REJECTED", "Rejected")}
      </div>
    </>
  );
}

/** The same approve or reject dialog for requests, pay types and rate cards. */
function decide(
  title: string,
  path: string,
  approve: boolean,
  send: (method: "PUT", path: string, body: unknown) => Promise<unknown>,
) {
  return {
    title,
    fields: [{ name: "note", label: "Note", type: "textarea" as const, optional: approve }],
    confirm: approve ? "Approve" : "Reject",
    danger: !approve,
    done: approve ? "Approved." : "Rejected.",
    submit: (v: Record<string, string>) =>
      send("PUT", path, { decision: approve ? "APPROVE" : "REJECT", note: v.note || undefined }),
  };
}

function TermsTab() {
  const { user } = useAuth();
  const load = useLoad<Terms[]>("admin/pay/terms");
  const technicians = useTechnicians();
  const { ask, send, ui } = useActions(load.reload);
  const today = istDay();
  const approve = (t: Terms, yes: boolean) =>
    ask(
      decide(
        `${yes ? "Approve" : "Reject"} ${payText(t)} for ${refName(t.technicianId)}?`,
        `admin/pay/terms/${t._id}/decide`,
        yes,
        send,
      ),
    );
  return (
    <>
      {ui}
      <DataTable
        load={load}
        empty="No technicians yet."
        head={["Technician", "Paid now", "Coming up", ""]}
        rows={
          load.data &&
          technicians.map((t) => {
            const own = load.data!.filter((row) => refId(row.technicianId) === t._id);
            const active = own
              .filter((row) => row.status === "ACTIVE")
              .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
            const now = active.find((row) => row.effectiveFrom <= today);
            const next = own.filter(
              (row) => row.status !== "REJECTED" && row.effectiveFrom > today,
            );
            return {
              key: t._id,
              cells: [
                <div key="name">
                  <strong>{t.name}</strong>
                  <div className="erp-dim">
                    {t.employmentType === "FIXXER_STAFF" ? "Fixxer staff" : "Partner"}
                  </div>
                </div>,
                now ? payText(now) : "Per job (standard)",
                next.length
                  ? next.map((row) => (
                      <div key={row._id} className="erp-row">
                        <span>
                          {payText(row)} from {dayTime(row.effectiveFrom)}
                        </span>
                        <Badge code={row.status}>
                          {row.status === "DRAFT" ? "Needs approval" : "Approved"}
                        </Badge>
                        {row.status === "DRAFT" && user?.role === "ADMIN" && (
                          <>
                            <Act main onClick={() => approve(row, true)}>
                              Approve
                            </Act>
                            <Act onClick={() => approve(row, false)}>Reject</Act>
                          </>
                        )}
                      </div>
                    ))
                  : "—",
                <Act
                  key="change"
                  onClick={() =>
                    ask({
                      title: `Change how ${t.name} is paid`,
                      note: "Monthly and hourly staff earn nothing per job. They still get money back for parts they bought.",
                      fields: [
                        { name: "mode", label: "Pay type", type: "select", options: MODES },
                        {
                          name: "monthlyAmount",
                          label: "Amount a month (₹)",
                          type: "number",
                          min: 1,
                          max: 100000,
                          step: "0.01",
                          show: (v) => v.mode.startsWith("MONTHLY"),
                        },
                        {
                          name: "hourlyRate",
                          label: "Amount an hour (₹)",
                          type: "number",
                          min: 1,
                          max: 10000,
                          step: "0.01",
                          show: (v) => v.mode === "HOURLY",
                        },
                        {
                          name: "effectiveFrom",
                          label: "Starts on",
                          type: "date",
                          initial: addDays(today, 1),
                          hint: "Tomorrow at the earliest.",
                        },
                      ],
                      confirm: "Send for approval",
                      done: "Saved. Another admin must approve it before it starts.",
                      submit: (v) =>
                        send("POST", "admin/pay/terms", {
                          technicianId: t._id,
                          mode: v.mode,
                          effectiveFrom: v.effectiveFrom,
                          ...(v.monthlyAmount && { monthlyAmount: Number(v.monthlyAmount) }),
                          ...(v.hourlyRate && { hourlyRate: Number(v.hourlyRate) }),
                        }),
                    })
                  }
                >
                  Change
                </Act>,
              ],
            };
          })
        }
      />
    </>
  );
}

function Rates() {
  const { user } = useAuth();
  const load = useLoad<RateCard[]>("admin/pay/rate-cards");
  const { ask, send, ui } = useActions(load.reload);
  return (
    <>
      {ui}
      <div className="erp-row erp-between">
        <p className="erp-dim">
          The share a technician earns on each job, before GST. With no rate card: 100% of labour
          and 10% of Fixxer parts.
        </p>
        <Act
          main
          onClick={() =>
            ask({
              title: "New job rates",
              fields: [
                { name: "appliesTo", label: "For", type: "select", options: APPLIES },
                {
                  name: "labourPercent",
                  label: "Share of labour (%)",
                  type: "number",
                  min: 0,
                  max: 100,
                  step: "0.01",
                  initial: "100",
                },
                {
                  name: "partsPercent",
                  label: "Share of Fixxer parts (%)",
                  type: "number",
                  min: 0,
                  max: 100,
                  step: "0.01",
                  initial: "10",
                },
                {
                  name: "effectiveFrom",
                  label: "Starts on",
                  type: "date",
                  initial: addDays(istDay(), 1),
                },
                { name: "note", label: "Note", type: "textarea", optional: true },
              ],
              confirm: "Send for approval",
              done: "Saved. Another admin must approve it.",
              submit: (v) =>
                send("POST", "admin/pay/rate-cards", {
                  appliesTo: v.appliesTo,
                  labourPercent: Number(v.labourPercent),
                  partsPercent: Number(v.partsPercent),
                  effectiveFrom: `${v.effectiveFrom}T00:00:00+05:30`,
                  note: v.note || undefined,
                }),
            })
          }
        >
          New rates
        </Act>
      </div>
      <DataTable
        load={load}
        empty="No rate cards. The standard rates apply."
        head={["Version", "For", num("Labour"), num("Fixxer parts"), "Starts", "Status", ""]}
        rows={load.data?.map((card) => ({
          key: card._id,
          cells: [
            card.version,
            labelIn(APPLIES, card.appliesTo),
            `${card.labourPercent}%`,
            `${card.partsPercent}%`,
            dayTime(card.effectiveFrom),
            <Badge key="status" code={card.status} />,
            card.status === "DRAFT" && user?.role === "ADMIN" && (
              <div className="erp-row" key="actions">
                <Act
                  main
                  onClick={() =>
                    ask(
                      decide(
                        "Approve these rates?",
                        `admin/pay/rate-cards/${card._id}/decide`,
                        true,
                        send,
                      ),
                    )
                  }
                >
                  Approve
                </Act>
                <Act
                  onClick={() =>
                    ask(
                      decide(
                        "Reject these rates?",
                        `admin/pay/rate-cards/${card._id}/decide`,
                        false,
                        send,
                      ),
                    )
                  }
                >
                  Reject
                </Act>
              </div>
            ),
          ],
        }))}
      />
    </>
  );
}

function StatementTab() {
  const technicians = useTechnicians();
  const today = istDay();
  const [technicianId, setTechnician] = useState("");
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`);
  const [to, setTo] = useState(today);
  const load = useLoad<Statement>(
    technicianId && from && to
      ? `admin/pay/statement?technicianId=${technicianId}&from=${from}&to=${to}`
      : null,
  );
  const data = load.data;
  const minutes = data?.timesheets.reduce(
    (sum, sheet) =>
      sum +
      (sheet.minutesWorked ?? 0) +
      (sheet.corrections ?? []).reduce((s, c) => s + c.deltaMinutes, 0),
    0,
  );
  return (
    <>
      <div className="erp-panel">
        <div className="erp-fields">
          <label>
            <span className="admin-label">Technician</span>
            <select
              className="admin-input"
              value={technicianId}
              onChange={(e) => setTechnician(e.target.value)}
            >
              <option value="">Choose</option>
              {technicianOptions(technicians).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="admin-label">From</span>
            <input
              className="admin-input"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            <span className="admin-label">To</span>
            <input
              className="admin-input"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
      </div>
      {!technicianId && (
        <div className="erp-empty">Choose a technician to see what they earned and were paid.</div>
      )}
      {load.loading && <Loading />}
      {load.error && <Notice bad>{load.error}</Notice>}
      {data && (
        <>
          <Cards
            items={[
              { label: "Earned in this period", value: fromRupees(data.total) },
              {
                label: "Not yet paid",
                value: fromRupees(data.notYetPaid),
                note: "Everything up to the end date",
              },
              { label: "Hours", value: hours(minutes) },
              { label: "Open pay requests", value: data.openRequests.length },
            ]}
          />
          <DataTable
            title="Earnings"
            empty="Nothing earned in this period."
            head={["Date", "What for", "Job", num("Amount"), "State"]}
            rows={data.lines.map((line) => ({
              key: line._id,
              cells: [
                when(line.earnedAt),
                line.description?.replace(/ for [0-9a-f]{24}$/, "") || words(line.type),
                line.bookingId ? (
                  <Link key="job" href={`/admin/bookings/${line.bookingId}`}>
                    {shortId(line.bookingId)}
                  </Link>
                ) : (
                  "—"
                ),
                fromRupees(line.amount),
                line.disputed
                  ? "Disputed, on hold"
                  : line.paid
                    ? "Paid"
                    : line.settlementStatus
                      ? `In settlement: ${words(line.settlementStatus)}`
                      : "Not in a settlement yet",
              ],
            }))}
          />
          <DataTable
            title="Settlements"
            empty="No settlements in this period."
            head={["Date", num("Amount"), "Status"]}
            rows={data.settlements.map((s) => ({
              key: s._id,
              cells: [
                <Link key="s" href={`/admin/settlements/${s._id}`}>
                  {dayTime(s.settlementDate)}
                </Link>,
                fromRupees(s.netPayable),
                <Badge key="status" code={s.status} />,
              ],
            }))}
          />
        </>
      )}
    </>
  );
}
