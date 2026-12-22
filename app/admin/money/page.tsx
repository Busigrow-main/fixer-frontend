"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";
import { dayTime, fromPaise, hasRole, methodName, refName, shortId, when } from "@/app/lib/erp";
import {
  Act,
  Badge,
  DataTable,
  Filter,
  PageHead,
  Tabs,
  num,
  useActions,
  useLoad,
  useTab,
} from "../components/erp-ui";

type Receipt = {
  _id: string;
  bookingId: string;
  amount: number;
  method?: string;
  kind?: string;
  reference?: string;
  recordedAt: string;
};
type Board = {
  cashInHand: {
    technicianId: string | null;
    technicianName: string;
    total: number;
    receipts: Receipt[];
  }[];
  handovers: {
    _id: string;
    technicianId: { name?: string } | string;
    localDate: string;
    expected: number;
    counted?: number;
    shortage?: number;
    status: "OPEN" | "COUNTED" | "ACCEPTED";
    note?: string;
  }[];
};

const TABS = [
  { value: "cash" as const, label: "Cash handover" },
  { value: "bank" as const, label: "Bank statement" },
];

export default function MoneyPage() {
  const { user } = useAuth();
  const finance = hasRole(user, "FINANCE");
  const tab = useTab(finance ? TABS : TABS.slice(0, 1));
  return (
    <div className="erp-stack">
      <PageHead
        title="Cash and bank"
        note="Count the cash technicians bring in, and match payments to the bank statement."
      />
      {finance && <Tabs value={tab} tabs={TABS} />}
      {tab === "cash" ? <Cash finance={finance} /> : <Bank />}
    </div>
  );
}

function Cash({ finance }: { finance: boolean }) {
  const load = useLoad<Board>("admin/cash-handovers");
  const { ask, run, send, busy, ui } = useActions(load.reload);
  return (
    <>
      {ui}
      <DataTable
        title="Cash still with technicians"
        load={load}
        empty="Nobody is holding cash."
        head={["Technician", num("Cash"), "Jobs", ""]}
        rows={load.data?.cashInHand.map((row) => ({
          key: row.technicianId ?? "none",
          cells: [
            <strong key="name">{row.technicianName}</strong>,
            <strong key="total">{fromPaise(row.total)}</strong>,
            row.receipts.map((r) => (
              <div key={r._id}>
                <Link href={`/admin/bookings/${r.bookingId}`}>{shortId(r.bookingId)}</Link>{" "}
                {fromPaise(r.amount)}, {when(r.recordedAt)}
              </div>
            )),
            finance && row.technicianId && (
              <Act
                key="open"
                main
                disabled={busy}
                onClick={() =>
                  void run(
                    () => send("POST", "admin/cash-handovers", { technicianId: row.technicianId }),
                    "Handover started. Count the cash next.",
                  )
                }
              >
                Start handover
              </Act>
            ),
          ],
        }))}
      />
      <DataTable
        title="Handovers"
        load={load}
        empty="No handovers yet."
        head={["Day", "Technician", num("Expected"), num("Counted"), num("Short"), "Status", ""]}
        rows={load.data?.handovers.map((row) => ({
          key: row._id,
          cells: [
            dayTime(row.localDate),
            refName(row.technicianId),
            fromPaise(row.expected),
            fromPaise(row.counted),
            fromPaise(row.shortage),
            <div key="status">
              <Badge code={row.status} />
              {row.note && <div className="erp-dim">{row.note}</div>}
            </div>,
            finance && row.status !== "ACCEPTED" && (
              <div className="erp-row" key="actions">
                <Act
                  onClick={() =>
                    ask({
                      title: `Count cash from ${refName(row.technicianId)}`,
                      note: "Count before you look at the expected amount.",
                      fields: [
                        {
                          name: "counted",
                          label: "Cash counted (₹)",
                          type: "number",
                          min: 0,
                          step: "0.01",
                        },
                      ],
                      confirm: "Save count",
                      submit: (v) =>
                        send("PUT", `admin/cash-handovers/${row._id}/count`, {
                          counted: Number(v.counted),
                        }),
                    })
                  }
                >
                  {row.status === "OPEN" ? "Count" : "Count again"}
                </Act>
                {row.status === "COUNTED" && (
                  <Act
                    main
                    onClick={() =>
                      ask({
                        title: "Accept this cash?",
                        note: row.shortage
                          ? `The count is off by ${fromPaise(row.shortage)}. Write what happened.`
                          : "The count matches.",
                        fields: [
                          {
                            name: "note",
                            label: "Note",
                            type: "textarea",
                            optional: !row.shortage,
                          },
                        ],
                        confirm: "Accept cash",
                        done: "Cash accepted.",
                        submit: (v) =>
                          send("PUT", `admin/cash-handovers/${row._id}/accept`, {
                            note: v.note || undefined,
                          }),
                      })
                    }
                  >
                    Accept
                  </Act>
                )}
              </div>
            ),
          ],
        }))}
      />
    </>
  );
}

type BankBoard = {
  lines: {
    _id: string;
    account: string;
    valueDate: string;
    amount: number;
    narration: string;
    ref: string;
    matched: { kind: string; id: string; amount: number }[];
    status: string;
    ignoreReason?: string;
  }[];
  receipts: Receipt[];
  payouts: {
    _id: string;
    amount: number;
    providerRef?: string;
    technicianId?: { name?: string } | string;
    createdAt?: string;
  }[];
};

function Bank() {
  const [status, setStatus] = useState("UNMATCHED");
  const load = useLoad<BankBoard>(`admin/bank-lines${status ? `?status=${status}` : ""}`);
  const { ask, run, send, busy, ui } = useActions(load.reload);
  const [account, setAccount] = useState("");
  const [file, setFile] = useState<File | null>(null);

  // Money in can only be a customer payment; money out a refund or a payout.
  const candidates = (amount: number) => {
    const room = Math.abs(amount);
    const list = [
      ...(load.data?.receipts ?? [])
        .filter((r) => (r.kind === "REFUND") === amount < 0)
        .map((r) => ({
          value: `RECEIPT:${r._id}`,
          amount: Math.abs(r.amount),
          label: `${r.kind === "REFUND" ? "Refund" : "Payment"} ${fromPaise(r.amount)}, ${methodName(r.method)} ${r.reference ?? ""}, booking ${shortId(r.bookingId)}, ${when(r.recordedAt)}`,
        })),
      ...(amount < 0 ? (load.data?.payouts ?? []) : []).map((p) => ({
        value: `PAYOUT_ATTEMPT:${p._id}`,
        amount: Math.abs(p.amount),
        label: `Payout ${fromPaise(p.amount)} to ${refName(p.technicianId)} ${p.providerRef ?? ""}`,
      })),
    ];
    // Exact amounts first.
    return list
      .filter((c) => c.amount <= room)
      .sort((a, b) => Number(b.amount === room) - Number(a.amount === room) || b.amount - a.amount);
  };

  return (
    <>
      {ui}
      <form
        className="erp-panel"
        onSubmit={(event) => {
          event.preventDefault();
          if (!file) return;
          void run(async () => {
            await send("POST", "admin/bank-lines/import", { account, csv: await file.text() });
          }, "Statement imported. Lines you had already were skipped.");
        }}
      >
        <h3>Import a bank statement</h3>
        <div className="erp-fields">
          <label>
            <span className="admin-label">Account name</span>
            <input
              className="admin-input"
              required
              placeholder="HDFC current"
              value={account}
              onChange={(event) => setAccount(event.target.value)}
            />
          </label>
          <label>
            <span className="admin-label">Statement (CSV)</span>
            <input
              className="admin-input"
              type="file"
              accept=".csv,text/csv"
              required
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <button className="admin-btn admin-btn-primary" disabled={busy}>
            Import statement
          </button>
        </div>
        <p className="erp-dim">
          Download the statement as CSV. The first line must name the columns: date, amount (or
          credit and debit), narration, ref.
        </p>
      </form>
      <Filter
        label="Statement lines to show"
        value={status}
        onChange={setStatus}
        options={[
          { value: "UNMATCHED", label: "Not matched" },
          { value: "PARTIAL", label: "Partly matched" },
          { value: "MATCHED", label: "Matched" },
          { value: "IGNORED", label: "Ignored" },
          { value: "", label: "All" },
        ]}
      />
      <DataTable
        title="Statement lines"
        load={load}
        empty="No lines here."
        head={["Date", num("Amount"), "Details", "Status", ""]}
        rows={load.data?.lines.map((line) => {
          const left = line.amount - line.matched.reduce((sum, m) => sum + m.amount, 0);
          const options = candidates(left);
          const open = ["UNMATCHED", "PARTIAL"].includes(line.status);
          return {
            key: line._id,
            cells: [
              <div key="date">
                {dayTime(line.valueDate)}
                <div className="erp-dim">{line.account}</div>
              </div>,
              <strong key="amount">{fromPaise(line.amount)}</strong>,
              <div key="details">
                {line.narration || "—"}
                <div className="erp-dim">{line.ref}</div>
              </div>,
              <div key="status">
                <Badge code={line.status} />
                {line.status === "PARTIAL" && <div className="erp-dim">{fromPaise(left)} left</div>}
                {line.ignoreReason && <div className="erp-dim">{line.ignoreReason}</div>}
              </div>,
              <div className="erp-row" key="actions">
                {open && options.length > 0 && (
                  <Act
                    main
                    onClick={() =>
                      ask({
                        title: `Match ${fromPaise(line.amount)}`,
                        note: "Pick the payment, refund or payout this line belongs to. One line can cover several.",
                        fields: [
                          { name: "target", label: "Belongs to", type: "select", options: options },
                        ],
                        confirm: "Match",
                        done: "Matched.",
                        submit: (v) => {
                          const [kind, id] = v.target.split(":");
                          return send("PUT", `admin/bank-lines/${line._id}/match`, { kind, id });
                        },
                      })
                    }
                  >
                    Match
                  </Act>
                )}
                {line.status === "UNMATCHED" && (
                  <Act
                    onClick={() =>
                      ask({
                        title: "Ignore this line?",
                        note: "For bank charges, rent and other money that is not in Fixxer.",
                        fields: [{ name: "reason", label: "Reason", type: "textarea" }],
                        confirm: "Ignore",
                        submit: (v) => send("PUT", `admin/bank-lines/${line._id}/ignore`, v),
                      })
                    }
                  >
                    Ignore
                  </Act>
                )}
                {line.matched.length > 0 && (
                  <Act
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => send("PUT", `admin/bank-lines/${line._id}/unmatch`),
                        "Match removed.",
                      )
                    }
                  >
                    Undo match
                  </Act>
                )}
              </div>,
            ],
          };
        })}
      />
      <DataTable
        title="UPI and card payments not seen in the bank yet"
        load={load}
        empty="Every payment is matched."
        head={["Recorded", "Booking", "Type", num("Amount"), "Reference"]}
        rows={load.data?.receipts.map((r) => ({
          key: r._id,
          cells: [
            when(r.recordedAt),
            <Link key="b" href={`/admin/bookings/${r.bookingId}`}>
              {shortId(r.bookingId)}
            </Link>,
            `${methodName(r.method)}${r.kind === "REFUND" ? " refund" : ""}`,
            fromPaise(r.amount),
            r.reference || "—",
          ],
        }))}
      />
    </>
  );
}
