"use client";

import { useEffect, useState } from "react";
import type { DragEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";
import { dayTime, fromPaise, hasRole, methodName, refName, shortId, when } from "@/app/lib/erp";
import {
  Act,
  Badge,
  DataTable,
  Filter,
  Loading,
  Notice,
  PageHead,
  Tabs,
  num,
  readDragData,
  setDragData,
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

/** A payment (receipt or payout) that can be dragged onto the bank line it settles. */
type Cand = {
  kind: "RECEIPT" | "PAYOUT_ATTEMPT";
  id: string;
  amount: number;
  sign: "in" | "out";
  label: string;
  sub: string;
};

function Bank() {
  const [status, setStatus] = useState("");
  const load = useLoad<BankBoard>(`admin/bank-lines${status ? `?status=${status}` : ""}`);
  const { ask, run, send, busy, ui } = useActions(load.reload);
  const [account, setAccount] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState<Cand | null>(null);
  const [overLine, setOverLine] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);

  useEffect(() => {
    if (!notice || notice.bad) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const data = load.data;
  const remaining = (line: BankBoard["lines"][number]) =>
    line.amount - line.matched.reduce((sum, m) => sum + m.amount, 0);
  const lineSign = (amount: number): "in" | "out" => (amount < 0 ? "out" : "in");

  // A money-in bank line can only match a customer payment; money-out a refund or payout.
  const cands: Cand[] = [
    ...(data?.receipts ?? []).map((r) => ({
      kind: "RECEIPT" as const,
      id: r._id,
      amount: Math.abs(r.amount),
      sign: (r.kind === "REFUND" ? "out" : "in") as "in" | "out",
      label: `${r.kind === "REFUND" ? "Refund" : "Payment"} ${fromPaise(r.amount)}`,
      sub: `${methodName(r.method)}${r.reference ? ` · ${r.reference}` : ""} · ${shortId(r.bookingId)}`,
    })),
    ...(data?.payouts ?? []).map((p) => ({
      kind: "PAYOUT_ATTEMPT" as const,
      id: p._id,
      amount: Math.abs(p.amount),
      sign: "out" as const,
      label: `Payout ${fromPaise(p.amount)}`,
      sub: `${refName(p.technicianId)}${p.providerRef ? ` · ${p.providerRef}` : ""}`,
    })),
  ];

  const fits = (c: Cand, line: BankBoard["lines"][number]) =>
    ["UNMATCHED", "PARTIAL"].includes(line.status) &&
    c.sign === lineSign(line.amount) &&
    c.amount <= Math.abs(remaining(line));

  const onDropLine = (e: DragEvent, line: BankBoard["lines"][number]) => {
    e.preventDefault();
    setOverLine(null);
    const c = readDragData<Cand>(e);
    setDrag(null);
    if (!c) return;
    if (!["UNMATCHED", "PARTIAL"].includes(line.status))
      return setNotice({ text: "That line is already settled.", bad: true });
    if (c.sign !== lineSign(line.amount))
      return setNotice({
        text: "A payment in matches a credit; a refund or payout matches a debit.",
        bad: true,
      });
    if (c.amount > Math.abs(remaining(line)))
      return setNotice({
        text: "That payment is larger than what is left on the line.",
        bad: true,
      });
    void run(
      () => send("PUT", `admin/bank-lines/${line._id}/match`, { kind: c.kind, id: c.id }),
      "Matched.",
    );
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
      {notice && <Notice bad={notice.bad}>{notice.text}</Notice>}
      <div className="erp-row erp-between">
        <Filter
          label="Statement lines to show"
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: "All" },
            { value: "UNMATCHED", label: "Not matched" },
            { value: "PARTIAL", label: "Partly matched" },
            { value: "MATCHED", label: "Matched" },
            { value: "IGNORED", label: "Ignored" },
          ]}
        />
        <span className="erp-dim">Drag a payment on the right onto the bank line it settles.</span>
      </div>
      <div className="erp-reconcile">
        <section className="erp-reconcile-pane">
          <h3>Statement lines</h3>
          <div className="erp-reconcile-list">
            {load.error ? (
              <Notice bad>{load.error}</Notice>
            ) : !data ? (
              <Loading />
            ) : data.lines.length === 0 ? (
              <div className="erp-empty">No lines here.</div>
            ) : (
              data.lines.map((line) => {
                const left = remaining(line);
                const open = ["UNMATCHED", "PARTIAL"].includes(line.status);
                const compatible = !!drag && fits(drag, line);
                const incompatible = !!drag && open && !compatible;
                return (
                  <div
                    key={line._id}
                    className={`erp-line${open ? " erp-line-open" : ""}${overLine === line._id ? " erp-line-over" : ""}${compatible ? " erp-line-ok" : ""}${incompatible ? " erp-line-no" : ""}`}
                    onDragOver={(e) => {
                      if (!drag || !open) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      setOverLine(line._id);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverLine(null);
                    }}
                    onDrop={(e) => onDropLine(e, line)}
                  >
                    <div className="erp-line-head">
                      <strong className={line.amount < 0 ? "erp-bad" : undefined}>
                        {fromPaise(line.amount)}
                      </strong>
                      <Badge code={line.status} />
                    </div>
                    <div className="erp-dim">
                      {dayTime(line.valueDate)} · {line.account}
                    </div>
                    <div>
                      {line.narration || "—"}{" "}
                      {line.ref && <span className="erp-dim">{line.ref}</span>}
                    </div>
                    {line.status === "PARTIAL" && (
                      <div className="erp-dim">{fromPaise(left)} left to match</div>
                    )}
                    {line.ignoreReason && <div className="erp-dim">{line.ignoreReason}</div>}
                    <div className="erp-row">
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
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
        <section className="erp-reconcile-pane">
          <h3>Payments waiting to be matched</h3>
          <div className="erp-reconcile-list">
            {!data ? (
              <Loading />
            ) : cands.length === 0 ? (
              <div className="erp-empty">Every payment is matched.</div>
            ) : (
              cands.map((c) => (
                <div
                  key={`${c.kind}:${c.id}`}
                  className={`erp-card erp-card-draggable${drag?.id === c.id ? " erp-card-dragging" : ""}`}
                  draggable
                  onDragStart={(e) => {
                    setDragData(e, c);
                    setDrag(c);
                  }}
                  onDragEnd={() => {
                    setDrag(null);
                    setOverLine(null);
                  }}
                >
                  <div className="erp-card-head">
                    <strong>{c.label}</strong>
                    <span className={`erp-pill erp-pill-${c.sign}`}>
                      {c.sign === "in" ? "IN" : "OUT"}
                    </span>
                  </div>
                  <div className="erp-dim">{c.sub}</div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </>
  );
}
