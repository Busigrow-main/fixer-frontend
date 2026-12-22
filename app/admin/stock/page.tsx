"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";
import { fromPaise, dayTime, hasRole, refName, shortId, when, words } from "@/app/lib/erp";
import {
  Act,
  Badge,
  Cards,
  DataTable,
  Notice,
  PageHead,
  PartPicker,
  Tabs,
  num,
  useTab,
  useActions,
  useLoad,
} from "../components/erp-ui";
import type { FormSpec, StockPart } from "../components/erp-ui";

type Supplier = { _id: string; name: string; phone?: string; gstin?: string; isActive?: boolean };
type Named = { _id: string; name: string } | string;
type Order = {
  _id: string;
  number: string;
  supplierId: Named;
  status: string;
  lines: {
    sparePartId: string;
    name: string;
    quantity: number;
    unitCostPaise: number;
    received: number;
  }[];
  receipts: { key: string; at: string; freightPaise: number }[];
  expectedAt?: string;
  note?: string;
  createdAt: string;
};

const TABS = [
  { value: "levels" as const, label: "Stock" },
  { value: "counts" as const, label: "Counts" },
  { value: "orders" as const, label: "Purchase orders" },
  { value: "suppliers" as const, label: "Suppliers" },
  { value: "credits" as const, label: "Supplier credits" },
  { value: "costs" as const, label: "Job costs" },
  { value: "moves" as const, label: "History" },
];

export default function StockPage() {
  const { user } = useAuth();
  const approver = hasRole(user, "FINANCE");
  const tabs = TABS.filter((t) => approver || t.value !== "costs");
  const tab = useTab(tabs);
  return (
    <div className="erp-stack">
      <PageHead
        title="Stock and purchasing"
        note="What is on the shelf, what it cost, what is on order, and what went wrong."
      />
      <Tabs value={tab} tabs={tabs} />
      {tab === "levels" && <Levels />}
      {tab === "counts" && <Counts approver={approver} />}
      {tab === "orders" && <Orders approver={approver} />}
      {tab === "suppliers" && <Suppliers />}
      {tab === "credits" && <Credits approver={approver} />}
      {tab === "costs" && <JobCosts />}
      {tab === "moves" && <Moves />}
    </div>
  );
}

function Levels() {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const load = useLoad<{
    data: StockPart[];
    units: number;
    valuePaise: number;
    unitsWithoutCost: number;
  }>(`admin/stock/levels?q=${encodeURIComponent(q)}`);
  const suppliers = useLoad<Supplier[]>("admin/stock/suppliers").data ?? [];
  const { ask, send, ui } = useActions(load.reload);
  const count = (part: StockPart): FormSpec => ({
    title: `Count ${part.name}`,
    note: "Count every good unit on the shelf, with the reserved ones. Leave out faulty units.",
    fields: [
      { name: "counted", label: "Units counted", type: "number", min: 0 },
      {
        name: "reason",
        label: "Reason, if the number is different",
        optional: true,
        hint: "For the first count, write “Opening stock”.",
      },
      ...(part.averageCostPaise == null
        ? [
            {
              name: "unitCost",
              label: "What one unit cost (₹)",
              type: "number" as const,
              min: 0.01,
              step: "0.01",
              optional: true,
              hint: "Only for the first count. Later costs come from purchase orders.",
            },
          ]
        : []),
    ],
    confirm: "Save count",
    done: "Count saved. A difference changes stock after someone else approves it.",
    submit: (v) =>
      send("POST", "admin/stock/counts", {
        sparePartId: part._id,
        counted: Number(v.counted),
        reason: v.reason || undefined,
        ...(v.unitCost && { unitCost: Number(v.unitCost) }),
      }),
  });
  const quarantine = (part: StockPart): FormSpec => ({
    title: `Clear faulty units of ${part.name}`,
    note: `${part.quarantinedStock} unit(s) are set aside as faulty.`,
    fields: [
      {
        name: "action",
        label: "What to do",
        type: "select",
        options: [
          { value: "SCRAP", label: "Throw away" },
          ...(suppliers.length
            ? [{ value: "SUPPLIER_RETURN", label: "Send back to the supplier" }]
            : []),
          { value: "RESTOCK", label: "It works, put it back in stock" },
        ],
      },
      {
        name: "quantity",
        label: "Units",
        type: "number",
        min: 1,
        max: part.quarantinedStock,
        initial: "1",
      },
      {
        name: "supplierId",
        label: "Supplier",
        type: "select",
        options: suppliers.map((s) => ({ value: s._id, label: s.name })),
        show: (v) => v.action === "SUPPLIER_RETURN",
      },
      {
        name: "expectedCredit",
        label: "Money expected back (₹)",
        type: "number",
        min: 0,
        step: "0.01",
        show: (v) => v.action === "SUPPLIER_RETURN",
      },
      { name: "reason", label: "Reason", type: "textarea" },
    ],
    confirm: "Clear units",
    submit: (v, key) =>
      send("POST", "admin/stock/quarantine", {
        key,
        sparePartId: part._id,
        action: v.action,
        quantity: Number(v.quantity),
        reason: v.reason,
        ...(v.action === "SUPPLIER_RETURN" && {
          supplierId: v.supplierId,
          expectedCredit: Number(v.expectedCredit),
        }),
      }),
  });
  return (
    <>
      {ui}
      <Cards
        items={[
          { label: "Units held", value: load.data?.units ?? "—" },
          { label: "Worth at cost", value: fromPaise(load.data?.valuePaise) },
          {
            label: "Units with no cost",
            value: load.data?.unitsWithoutCost ?? "—",
            bad: !!load.data?.unitsWithoutCost,
            note: load.data?.unitsWithoutCost
              ? "Profit shows too high until these have a cost"
              : undefined,
          },
        ]}
      />
      <form
        className="erp-row"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setQ(text.trim());
        }}
      >
        <input
          className="admin-input"
          style={{ maxWidth: 320 }}
          type="search"
          aria-label="Search parts"
          placeholder="Name, SKU or part number"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button className="admin-btn admin-btn-secondary">Search</button>
      </form>
      <DataTable
        load={load}
        empty="No parts found."
        head={["Part", num("Free"), num("Reserved"), num("Faulty"), num("Average cost"), ""]}
        rows={load.data?.data.map((part) => ({
          key: part._id,
          cells: [
            <div key="name">
              <strong>{part.name}</strong>
              <div className="erp-dim">{part.sku}</div>
            </div>,
            part.stock ?? 0,
            part.reservedStock ?? 0,
            part.quarantinedStock ?? 0,
            part.averageCostPaise == null ? "Not known" : fromPaise(part.averageCostPaise),
            <div className="erp-row" key="actions">
              <Act onClick={() => ask(count(part))}>Count</Act>
              {!!part.quarantinedStock && (
                <Act onClick={() => ask(quarantine(part))}>Clear faulty</Act>
              )}
            </div>,
          ],
        }))}
      />
    </>
  );
}

function Counts({ approver }: { approver: boolean }) {
  const load = useLoad<
    {
      _id: string;
      sparePartId: Named;
      expected: number;
      counted: number;
      difference: number;
      reason?: string;
      unitCostPaise?: number;
      status: string;
      createdAt: string;
    }[]
  >("admin/stock/counts");
  const { run, send, busy, ui } = useActions(load.reload);
  const decide = (id: string, decision: string) =>
    void run(
      () => send("PUT", `admin/stock/counts/${id}/decide`, { decision }),
      `Count ${words(decision === "APPROVE" ? "APPROVED" : "REJECTED").toLowerCase()}.`,
    );
  return (
    <>
      {ui}
      <DataTable
        load={load}
        empty="No counts yet. Start one from the Stock tab."
        head={[
          "Counted",
          "Part",
          num("System had"),
          num("Found"),
          num("Difference"),
          "Reason",
          "Status",
          "",
        ]}
        rows={load.data?.map((c) => ({
          key: c._id,
          cells: [
            when(c.createdAt),
            refName(c.sparePartId),
            c.expected,
            c.counted,
            <strong key="d">{c.difference > 0 ? `+${c.difference}` : c.difference}</strong>,
            <div key="r">
              {c.reason || "—"}
              {c.unitCostPaise && (
                <div className="erp-dim">Opening cost {fromPaise(c.unitCostPaise)}</div>
              )}
            </div>,
            <Badge key="s" code={c.status} />,
            approver && c.status === "PROPOSED" && (
              <div className="erp-row" key="a">
                <Act main disabled={busy} onClick={() => decide(c._id, "APPROVE")}>
                  Approve
                </Act>
                <Act disabled={busy} onClick={() => decide(c._id, "REJECT")}>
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

function Orders({ approver }: { approver: boolean }) {
  const load = useLoad<Order[]>("admin/stock/orders");
  const { ask, run, send, busy, ui } = useActions(load.reload);
  const [adding, setAdding] = useState(false);
  const receive = (order: Order): FormSpec => {
    const open = order.lines.filter((line) => line.quantity > line.received);
    return {
      title: `Receive ${order.number}`,
      note: "Enter what arrived. Delivery cost is shared over the parts by value.",
      fields: [
        ...open.map((line) => ({
          name: line.sparePartId,
          label: `${line.name} (${line.quantity - line.received} to come)`,
          type: "number" as const,
          min: 0,
          max: line.quantity - line.received,
          initial: String(line.quantity - line.received),
        })),
        {
          name: "freight",
          label: "Delivery cost (₹)",
          type: "number" as const,
          min: 0,
          step: "0.01",
          initial: "0",
        },
      ],
      confirm: "Add to stock",
      done: "Stock added.",
      submit: ({ freight, ...parts }, key) =>
        send("POST", `admin/stock/orders/${order._id}/receive`, {
          key,
          freight: Number(freight),
          lines: Object.entries(parts)
            .map(([sparePartId, quantity]) => ({ sparePartId, quantity: Number(quantity) }))
            .filter((line) => line.quantity > 0),
        }),
    };
  };
  const step = (order: Order, action: string, done: string) =>
    void run(() => send("PUT", `admin/stock/orders/${order._id}/${action}`), done);
  return (
    <>
      {ui}
      {adding ? (
        <NewOrder
          onClose={() => setAdding(false)}
          onSave={async (body) => {
            if (
              await run(
                () => send("POST", "admin/stock/orders", body),
                "Order saved. Approve it to place it.",
              )
            )
              setAdding(false);
          }}
          busy={busy}
        />
      ) : null}
      <DataTable
        title="Purchase orders"
        action={
          !adding && (
            <Act main onClick={() => setAdding(true)}>
              New purchase order
            </Act>
          )
        }
        load={load}
        empty="No purchase orders yet."
        head={["Order", "Supplier", "Parts", num("Total"), "Status", ""]}
        rows={load.data?.map((order) => ({
          key: order._id,
          cells: [
            <div key="n">
              <strong className="erp-nowrap">{order.number}</strong>
              <div className="erp-dim">{dayTime(order.createdAt)}</div>
              {order.expectedAt && <div className="erp-dim">Due {dayTime(order.expectedAt)}</div>}
            </div>,
            refName(order.supplierId),
            <div key="l">
              {order.lines.map((line) => (
                <div key={line.sparePartId}>
                  {line.name}: {line.received} of {line.quantity} at {fromPaise(line.unitCostPaise)}
                </div>
              ))}
              {order.note && <div className="erp-dim">{order.note}</div>}
            </div>,
            <div key="t">
              {fromPaise(order.lines.reduce((sum, l) => sum + l.quantity * l.unitCostPaise, 0))}
              {order.receipts.length > 0 && (
                <div className="erp-dim">
                  + {fromPaise(order.receipts.reduce((sum, r) => sum + r.freightPaise, 0))} delivery
                </div>
              )}
            </div>,
            <Badge key="s" code={order.status} />,
            <div className="erp-row" key="a">
              {order.status === "DRAFT" && approver && (
                <Act main disabled={busy} onClick={() => step(order, "approve", "Order approved.")}>
                  Approve
                </Act>
              )}
              {["ORDERED", "PARTIALLY_RECEIVED"].includes(order.status) && (
                <Act main onClick={() => ask(receive(order))}>
                  Receive
                </Act>
              )}
              {order.status === "PARTIALLY_RECEIVED" && (
                <Act disabled={busy} onClick={() => step(order, "close", "Order closed.")}>
                  No more coming
                </Act>
              )}
              {["DRAFT", "ORDERED"].includes(order.status) && (
                <Act
                  onClick={() =>
                    ask({
                      title: `Cancel ${order.number}?`,
                      fields: [],
                      confirm: "Cancel order",
                      danger: true,
                      done: "Order cancelled.",
                      submit: () => send("PUT", `admin/stock/orders/${order._id}/cancel`),
                    })
                  }
                >
                  Cancel
                </Act>
              )}
            </div>,
          ],
        }))}
      />
    </>
  );
}

function NewOrder({
  onSave,
  onClose,
  busy,
}: {
  onSave: (body: unknown) => Promise<void>;
  onClose: () => void;
  busy: boolean;
}) {
  const suppliers = useLoad<Supplier[]>("admin/stock/suppliers");
  const blank = () => ({ key: crypto.randomUUID(), sparePartId: "", quantity: "1", unitCost: "" });
  const [supplierId, setSupplier] = useState("");
  const [expectedAt, setExpected] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState([blank()]);
  const edit = (key: string, change: Partial<(typeof lines)[number]>) =>
    setLines((now) => now.map((line) => (line.key === key ? { ...line, ...change } : line)));
  if (suppliers.data?.length === 0)
    return <Notice bad>Add a supplier first, in the Suppliers tab.</Notice>;
  return (
    <form
      className="erp-panel"
      onSubmit={(event) => {
        event.preventDefault();
        void onSave({
          supplierId,
          expectedAt: expectedAt || undefined,
          note: note.trim() || undefined,
          lines: lines.map((line) => ({
            sparePartId: line.sparePartId,
            quantity: Number(line.quantity),
            unitCost: Number(line.unitCost),
          })),
        });
      }}
    >
      <h3>New purchase order</h3>
      <div className="erp-fields">
        <label>
          <span className="admin-label">Supplier</span>
          <select
            className="admin-input"
            required
            value={supplierId}
            onChange={(e) => setSupplier(e.target.value)}
          >
            <option value="">Choose</option>
            {suppliers.data?.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="admin-label">Expected on (optional)</span>
          <input
            className="admin-input"
            type="date"
            value={expectedAt}
            onChange={(e) => setExpected(e.target.value)}
          />
        </label>
        <label>
          <span className="admin-label">Note (optional)</span>
          <input className="admin-input" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      {lines.map((line, index) => (
        <div className="erp-row" key={line.key} style={{ alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 320px" }}>
            <label className="admin-label" htmlFor={line.key}>
              Part {index + 1}
            </label>
            <PartPicker
              id={line.key}
              value={line.sparePartId}
              onChange={(sparePartId) => edit(line.key, { sparePartId })}
            />
          </div>
          <label style={{ width: 90 }}>
            <span className="admin-label">Units</span>
            <input
              className="admin-input"
              type="number"
              min={1}
              required
              value={line.quantity}
              onChange={(e) => edit(line.key, { quantity: e.target.value })}
            />
          </label>
          <label style={{ width: 130 }}>
            <span className="admin-label">Cost each (₹)</span>
            <input
              className="admin-input"
              type="number"
              min={0}
              step="0.01"
              required
              value={line.unitCost}
              onChange={(e) => edit(line.key, { unitCost: e.target.value })}
            />
          </label>
          {lines.length > 1 && (
            <Act onClick={() => setLines((now) => now.filter((l) => l.key !== line.key))}>
              Remove
            </Act>
          )}
        </div>
      ))}
      <div className="erp-row">
        <Act onClick={() => setLines((now) => [...now, blank()])}>Add another part</Act>
        <button className="admin-btn admin-btn-primary admin-btn-sm" disabled={busy}>
          Save order
        </button>
        <Act onClick={onClose}>Cancel</Act>
      </div>
    </form>
  );
}

function Suppliers() {
  const load = useLoad<Supplier[]>("admin/stock/suppliers");
  const { ask, send, ui } = useActions(load.reload);
  return (
    <>
      {ui}
      <DataTable
        title="Suppliers"
        action={
          <Act
            main
            onClick={() =>
              ask({
                title: "Add a supplier",
                fields: [
                  { name: "name", label: "Name" },
                  { name: "phone", label: "Phone", optional: true },
                  { name: "gstin", label: "GSTIN", optional: true },
                ],
                confirm: "Add supplier",
                submit: (v) =>
                  send("POST", "admin/stock/suppliers", {
                    name: v.name,
                    phone: v.phone || undefined,
                    gstin: v.gstin.toUpperCase() || undefined,
                  }),
              })
            }
          >
            Add supplier
          </Act>
        }
        load={load}
        empty="No suppliers yet."
        head={["Name", "Phone", "GSTIN"]}
        rows={load.data?.map((s) => ({
          key: s._id,
          cells: [<strong key="n">{s.name}</strong>, s.phone || "—", s.gstin || "—"],
        }))}
      />
    </>
  );
}

function Credits({ approver }: { approver: boolean }) {
  const load = useLoad<
    {
      _id: string;
      supplierId: Named;
      sparePartId: Named;
      quantity: number;
      expectedPaise: number;
      receivedPaise?: number;
      status: string;
      note?: string;
      createdAt: string;
    }[]
  >("admin/stock/credits");
  const { ask, send, ui } = useActions(load.reload);
  return (
    <>
      {ui}
      <DataTable
        load={load}
        empty="No parts sent back to suppliers."
        head={["Sent back", "Supplier", "Part", num("Expected"), num("Received"), "Status", ""]}
        rows={load.data?.map((c) => ({
          key: c._id,
          cells: [
            when(c.createdAt),
            refName(c.supplierId),
            `${c.quantity} × ${refName(c.sparePartId)}`,
            fromPaise(c.expectedPaise),
            fromPaise(c.receivedPaise),
            <div key="s">
              <Badge code={c.status} />
              {c.note && <div className="erp-dim">{c.note}</div>}
            </div>,
            approver && c.status === "OPEN" && (
              <Act
                key="a"
                main
                onClick={() =>
                  ask({
                    title: `What did ${refName(c.supplierId)} do?`,
                    fields: [
                      {
                        name: "outcome",
                        label: "Result",
                        type: "select",
                        options: [
                          { value: "CREDITED", label: "Gave money back" },
                          { value: "REPLACED", label: "Sent new units (adds them to stock)" },
                          { value: "REJECTED", label: "Refused" },
                        ],
                      },
                      {
                        name: "received",
                        label: "Money received (₹)",
                        type: "number",
                        min: 0.01,
                        step: "0.01",
                        initial: String(c.expectedPaise / 100),
                        show: (v) => v.outcome === "CREDITED",
                      },
                      { name: "note", label: "Credit note number or reason" },
                    ],
                    confirm: "Save result",
                    submit: (v) =>
                      send("PUT", `admin/stock/credits/${c._id}/settle`, {
                        outcome: v.outcome,
                        note: v.note,
                        ...(v.received && { received: Number(v.received) }),
                      }),
                  })
                }
              >
                Settle
              </Act>
            ),
          ],
        }))}
      />
    </>
  );
}

function JobCosts() {
  const load = useLoad<
    {
      _id: string;
      bookingId: string;
      kind: string;
      amountPaise: number;
      reason: string;
      status: string;
      createdAt: string;
    }[]
  >("admin/stock/expenses");
  const { run, send, busy, ui } = useActions(load.reload);
  const decide = (id: string, decision: string) =>
    void run(() => send("PUT", `admin/stock/expenses/${id}/decide`, { decision }), "Saved.");
  return (
    <>
      {ui}
      <DataTable
        load={load}
        empty="No travel, revisit or other job costs yet. Add them on a booking."
        head={["Added", "Booking", "Kind", num("Amount"), "Reason", "Status", ""]}
        rows={load.data?.map((e) => ({
          key: e._id,
          cells: [
            when(e.createdAt),
            <Link key="b" href={`/admin/bookings/${e.bookingId}`}>
              {shortId(e.bookingId)}
            </Link>,
            words(e.kind),
            fromPaise(e.amountPaise),
            e.reason,
            <Badge key="s" code={e.status} />,
            e.status === "PROPOSED" && (
              <div className="erp-row" key="a">
                <Act main disabled={busy} onClick={() => decide(e._id, "APPROVE")}>
                  Approve
                </Act>
                <Act disabled={busy} onClick={() => decide(e._id, "REJECT")}>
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

function Moves() {
  const load = useLoad<
    {
      _id: string;
      kind: string;
      sparePartId: Named;
      stockChange: number;
      quarantineChange: number;
      valuePaise?: number;
      bookingId?: string;
      reason?: string;
      createdAt: string;
    }[]
  >("admin/stock/entries");
  const signed = (n: number) => (n > 0 ? `+${n}` : n || "—");
  return (
    <DataTable
      title="Latest stock changes from purchases, counts, faulty units and consumables"
      load={load}
      empty="Nothing yet."
      head={["When", "Part", "What", num("Stock"), num("Faulty"), num("Value"), "Reason"]}
      rows={load.data?.map((e) => ({
        key: e._id,
        cells: [
          when(e.createdAt),
          refName(e.sparePartId),
          words(e.kind),
          signed(e.stockChange),
          signed(e.quarantineChange),
          fromPaise(e.valuePaise),
          <div key="r">
            {e.reason || "—"}{" "}
            {e.bookingId && (
              <Link href={`/admin/bookings/${e.bookingId}`}>{shortId(e.bookingId)}</Link>
            )}
          </div>,
        ],
      }))}
    />
  );
}
