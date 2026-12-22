"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "@/app/context/AuthContext";
import {
  addsUp,
  fromPaise,
  fromRupees,
  hasRole,
  istDay,
  istMoment,
  methodName,
  when,
  words,
} from "@/app/lib/erp";
import { Act, Badge, DataTable, Notice, num, useActions, useLoad } from "./erp-ui";

const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
];

type Receipt = {
  _id: string;
  method: string;
  kind: string;
  amount: number;
  reference?: string;
  reason?: string;
  recordedAt: string;
};
type Expense = { _id: string; kind: string; amountPaise: number; reason: string; status: string };

/** Payments, refunds, arrival and job costs for one booking. Everything is entered by hand. */
export default function BookingMoney({
  booking,
  onChange,
}: {
  booking: {
    _id: string;
    status: string;
    paymentStatus?: string;
    arrivedAt?: string;
    jobClosed?: boolean;
    technicianId?: unknown;
    invoiceData?: { totalAmount?: number };
  };
  onChange: () => unknown;
}) {
  const { user } = useAuth();
  const id = booking._id;
  const finance = hasRole(user, "FINANCE");
  const receipts = useLoad<Receipt[]>(`admin/bookings/${id}/receipts`);
  const expenses = useLoad<Expense[]>(finance ? `admin/stock/expenses?bookingId=${id}` : null);
  const { ask, run, send, busy, ui } = useActions(() =>
    Promise.all([receipts.reload(), expenses.reload(), onChange()]),
  );
  const [paying, setPaying] = useState(false);
  const total = Number(booking.invoiceData?.totalAmount || 0);
  const done = booking.jobClosed || ["COMPLETED", "PAYMENT_COLLECTED"].includes(booking.status);
  const unpaid = !booking.paymentStatus || booking.paymentStatus === "UNPAID";
  const rows = receipts.data ?? [];
  const collected = rows.filter((r) => r.kind !== "REFUND");
  const left =
    collected.reduce((sum, r) => sum + r.amount, 0) -
    rows.filter((r) => r.kind === "REFUND").reduce((sum, r) => sum + Math.abs(r.amount), 0);

  return (
    <section id="payment" className="admin-card erp-stack" style={{ padding: 20, gap: 16 }}>
      <h3 style={{ fontSize: 16, fontWeight: 800 }}>Payment and job costs</h3>
      {ui}
      <div className="erp-row">
        {hasRole(user, "DISPATCH") && !!booking.technicianId && !booking.arrivedAt && !done && (
          <Act
            onClick={() =>
              ask({
                title: "Record arrival",
                note: "When did the technician reach the customer?",
                fields: [
                  { name: "day", label: "Day", type: "date", initial: istDay() },
                  {
                    name: "time",
                    label: "Time",
                    type: "time",
                    initial: new Date().toLocaleTimeString("en-GB", {
                      timeZone: "Asia/Kolkata",
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  },
                  {
                    name: "reason",
                    label: "How do you know?",
                    initial: "Technician called the office",
                  },
                ],
                confirm: "Save arrival",
                done: "Arrival saved.",
                submit: (v) =>
                  send("POST", `admin/bookings/${id}/arrival`, {
                    at: istMoment(v.day, v.time),
                    reason: v.reason,
                  }),
              })
            }
          >
            Record arrival
          </Act>
        )}
        {finance && unpaid && done && total > 0 && !!booking.technicianId && !paying && (
          <Act main onClick={() => setPaying(true)}>
            Record payment ({fromRupees(total)})
          </Act>
        )}
        {finance && left > 0 && (
          <Act
            onClick={() =>
              ask({
                title: "Refund the customer",
                note: `Up to ${fromPaise(left)} can be refunded. The technician’s earnings do not change.`,
                fields: [
                  {
                    name: "amount",
                    label: "Amount (₹)",
                    type: "number",
                    min: 0.01,
                    max: left / 100,
                    step: "0.01",
                  },
                  { name: "method", label: "Paid back by", type: "select", options: METHODS },
                  {
                    name: "reference",
                    label: "UPI or card reference",
                    show: (v) => v.method !== "CASH",
                  },
                  { name: "reason", label: "Reason", type: "textarea" },
                ],
                confirm: "Record refund",
                danger: true,
                done: "Refund recorded.",
                submit: (v, key) =>
                  send("POST", `admin/bookings/${id}/refunds`, {
                    amount: Number(v.amount),
                    method: v.method,
                    reason: v.reason,
                    reference: v.reference || undefined,
                    idempotencyKey: key,
                  }),
              })
            }
          >
            Refund
          </Act>
        )}
        {hasRole(user, "FINANCE", "DISPATCH", "SUPPORT") && (
          <Act
            onClick={() =>
              ask({
                title: "Add a job cost",
                note: "Money Fixxer spent on this job. It counts after someone else approves it.",
                fields: [
                  {
                    name: "kind",
                    label: "For",
                    type: "select",
                    options: [
                      { value: "TRAVEL", label: "Travel" },
                      { value: "REVISIT", label: "Second visit" },
                      { value: "OTHER", label: "Other" },
                    ],
                  },
                  {
                    name: "amount",
                    label: "Amount (₹)",
                    type: "number",
                    min: 0.01,
                    max: 100000,
                    step: "0.01",
                  },
                  { name: "reason", label: "Reason", type: "textarea" },
                ],
                confirm: "Add cost",
                done: "Cost added. Someone else must approve it.",
                submit: (v, key) =>
                  send("POST", "admin/stock/expenses", {
                    ...v,
                    amount: Number(v.amount),
                    bookingId: id,
                    key,
                  }),
              })
            }
          >
            Add job cost
          </Act>
        )}
        {hasRole(user, "STORES", "FINANCE") && (
          <Act
            onClick={() =>
              ask({
                title: "Consumable used",
                note: "Gas, tape and similar items used on this job and not charged to the customer. Takes them out of stock.",
                fields: [
                  { name: "sparePartId", label: "Item", type: "part" },
                  { name: "quantity", label: "Units", type: "number", min: 1, initial: "1" },
                  { name: "reason", label: "Used for" },
                ],
                confirm: "Take from stock",
                submit: (v, key) =>
                  send("POST", "admin/stock/consumables", {
                    ...v,
                    quantity: Number(v.quantity),
                    bookingId: id,
                    key,
                  }),
              })
            }
          >
            Consumable used
          </Act>
        )}
      </div>
      {finance && unpaid && !done && total > 0 && (
        <p className="erp-dim">
          Payment can be recorded once the job is completed with the customer’s code.
        </p>
      )}
      {booking.arrivedAt && (
        <p className="erp-dim">Technician arrived {when(booking.arrivedAt)}.</p>
      )}
      {paying && (
        <PayForm
          total={total}
          busy={busy}
          onClose={() => setPaying(false)}
          onSave={async (payments) => {
            const [first, ...alsoPaid] = payments;
            const body = { ...first, ...(alsoPaid.length && { alsoPaid }) };
            if (
              await run(
                () => send("POST", `admin/bookings/${id}/receipts`, body),
                "Payment recorded.",
              )
            )
              setPaying(false);
          }}
        />
      )}
      <DataTable
        load={receipts}
        empty="No payment recorded yet."
        head={["When", "What", num("Amount"), "Reference"]}
        rows={receipts.data?.map((r) => ({
          key: r._id,
          cells: [
            when(r.recordedAt),
            `${methodName(r.method)} ${r.kind === "REFUND" ? "refund" : "payment"}`,
            fromPaise(r.amount),
            r.reason || r.reference || "—",
          ],
        }))}
      />
      {!!expenses.data?.length && (
        <DataTable
          title="Job costs"
          empty=""
          head={["For", num("Amount"), "Reason", "Status"]}
          rows={expenses.data.map((e) => ({
            key: e._id,
            cells: [
              words(e.kind),
              fromPaise(e.amountPaise),
              e.reason,
              <Badge key="s" code={e.status} />,
            ],
          }))}
        />
      )}
    </section>
  );
}

type Payment = { method: string; amount: number; reference?: string };

function PayForm({
  total,
  busy,
  onSave,
  onClose,
}: {
  total: number;
  busy: boolean;
  onSave: (payments: Payment[]) => Promise<void>;
  onClose: () => void;
}) {
  const [rows, setRows] = useState([{ method: "CASH", amount: String(total), reference: "" }]);
  const [error, setError] = useState("");
  const edit = (index: number, change: Partial<(typeof rows)[number]>) =>
    setRows((now) => now.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !addsUp(
        rows.map((r) => r.amount),
        total,
      )
    ) {
      setError(`The payments must add up to ${fromRupees(total)} exactly.`);
      return;
    }
    setError("");
    void onSave(
      rows.map((r) => ({
        method: r.method,
        amount: Number(r.amount),
        ...(r.method !== "CASH" && r.reference.trim() && { reference: r.reference.trim() }),
      })),
    );
  };
  return (
    <form className="erp-stack" style={{ gap: 12 }} onSubmit={submit}>
      <strong>How did the customer pay {fromRupees(total)}?</strong>
      {rows.map((row, index) => (
        <div className="erp-row" key={index}>
          <select
            className="admin-input"
            style={{ width: 110 }}
            aria-label={`Payment ${index + 1} method`}
            value={row.method}
            onChange={(e) => edit(index, { method: e.target.value })}
          >
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <input
            className="admin-input"
            style={{ width: 130 }}
            type="number"
            min={0.01}
            step="0.01"
            required
            aria-label={`Payment ${index + 1} amount in rupees`}
            value={row.amount}
            onChange={(e) => edit(index, { amount: e.target.value })}
          />
          {row.method !== "CASH" && (
            <input
              className="admin-input"
              style={{ width: 220 }}
              maxLength={200}
              required
              aria-label={`Payment ${index + 1} reference`}
              placeholder="UPI or card reference"
              value={row.reference}
              onChange={(e) => edit(index, { reference: e.target.value })}
            />
          )}
          {rows.length > 1 && (
            <Act onClick={() => setRows((now) => now.filter((_, i) => i !== index))}>Remove</Act>
          )}
        </div>
      ))}
      {error && <Notice bad>{error}</Notice>}
      <div className="erp-row">
        {rows.length < 5 && (
          <Act
            onClick={() => setRows((now) => [...now, { method: "UPI", amount: "", reference: "" }])}
          >
            Split the payment
          </Act>
        )}
        <button className="admin-btn admin-btn-primary admin-btn-sm" disabled={busy}>
          Record payment
        </button>
        <Act onClick={onClose}>Cancel</Act>
      </div>
    </form>
  );
}
