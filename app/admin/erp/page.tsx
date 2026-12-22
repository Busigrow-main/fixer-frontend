"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import {
  STAFF_ROLES,
  hasRole,
  istDay,
  istMoment,
  refName,
  dayTime,
  shortId,
  when,
  words,
} from "@/app/lib/erp";
import type { StaffRole } from "@/app/lib/erp";
import {
  Act,
  Badge,
  Cards,
  DataTable,
  Notice,
  PageHead,
  Filter,
  Icon,
  Loading,
  useActions,
  useLoad,
} from "../components/erp-ui";
import type { FormField } from "../components/erp-ui";

type Todo = {
  data: {
    id: string;
    kind: string;
    title: string;
    detail: string | null;
    ownerRole: StaffRole;
    bookingId: string | null;
    technicianName: string | null;
    since: string | null;
    dueAt: string | null;
    overdue: boolean;
    href: string;
  }[];
  total: number;
  overdue: number;
};
type Named = { name?: string; fullName?: string; phone?: string } | string | null;
type Found = {
  data: {
    _id: string;
    status: string;
    contactPhone?: string;
    createdAt: string;
    userId?: { fullName?: string; phone?: string } | null;
    serviceId?: Named;
    technicianId?: Named;
    productDetails?: { serialNumber?: string };
    jobDetails?: { invoiceNumber?: string };
  }[];
  more: boolean;
};
type CasePromise = {
  _id: string;
  type: string;
  status: string;
  description?: string;
  resolution?: string;
  ownerRole?: StaffRole;
  dueAt?: string;
  contacts?: { at: string; channel: string; outcome: string; note?: string }[];
};
type Timeline = {
  booking: {
    status: string;
    contactPhone?: string;
    scheduledStart?: string;
    serviceId?: Named;
    technicianId?: Named;
  };
  promises: CasePromise[];
  events: { at: string; kind: string; title: string; detail: string | null }[];
};
type Ready = {
  ready?: boolean;
  blockers?: string[];
  shortlist?: { technicianId: string; name?: string; why?: string[] }[];
};

const EVENT_ICONS: Record<string, string> = {
  BOOKING: "calendar_add_on",
  ARRIVAL: "location_on",
  VISIT: "home_repair_service",
  CONTACT: "call",
  PROMISE: "handshake",
  PART: "build",
  MONEY: "payments",
  PAY: "account_balance_wallet",
};
const roleLabel = (role?: string) => STAFF_ROLES.find((r) => r.value === role)?.label ?? "Support";
const OWNERS = STAFF_ROLES.filter((r) => r.value !== "BRANCH_OWNER");
const PROMISE_TYPES = [
  "CALLBACK",
  "CUSTOMER_UPDATE",
  "PART_REQUEST",
  "SLOT_CHANGE",
  "REFUND",
  "STOCK_CORRECTION",
  "TIMESHEET",
];

export default function ErpPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Desk />
    </Suspense>
  );
}

function Desk() {
  const bookingId = useSearchParams().get("bookingId");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  if (bookingId)
    return (
      <div className="erp-stack">
        <Case key={bookingId} id={bookingId} />
      </div>
    );
  return (
    <div className="erp-stack">
      <PageHead
        title="To-do and cases"
        note="What needs doing now, and everything that happened on a job."
      >
        <form
          role="search"
          className="erp-row"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(text.trim());
          }}
        >
          <input
            className="admin-input"
            style={{ width: 290 }}
            type="search"
            aria-label="Find a case"
            placeholder="Phone, name, serial or invoice number"
            minLength={3}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button className="admin-btn admin-btn-secondary">Find</button>
        </form>
      </PageHead>
      {query ? <Results query={query} onClear={() => setQuery("")} /> : <TodoList />}
    </div>
  );
}

function TodoList() {
  const load = useLoad<Todo>("erp/todo");
  const [team, setTeam] = useState("");
  const data = load.data;
  const teams = [...new Set(data?.data.map((item) => item.ownerRole))];
  return (
    <>
      <Cards
        items={[
          { label: "To do", value: data?.total ?? "—" },
          { label: "Overdue", value: data?.overdue ?? "—", bad: !!data?.overdue },
        ]}
      />
      <div className="erp-row erp-between">
        {teams.length > 1 ? (
          <Filter
            label="Team"
            value={team}
            onChange={setTeam}
            options={[
              { value: "", label: "Everyone" },
              ...teams.map((role) => ({ value: role as string, label: roleLabel(role) })),
            ]}
          />
        ) : (
          <span />
        )}
        <Act onClick={() => void load.reload()}>Refresh</Act>
      </div>
      <DataTable
        load={load}
        empty="Nothing to do. Everything is up to date."
        head={["What to do", "Case", "Technician", "Team", "Due", ""]}
        rows={data?.data
          .filter((item) => !team || item.ownerRole === team)
          .map((item) => ({
            key: item.id,
            cells: [
              <div key="t">
                <strong>{item.title}</strong>
                {item.detail && <div className="erp-dim">{item.detail}</div>}
              </div>,
              item.bookingId ? (
                <Link key="c" href={`/admin/erp?bookingId=${item.bookingId}`}>
                  {shortId(item.bookingId)}
                </Link>
              ) : (
                "—"
              ),
              item.technicianName ?? "—",
              roleLabel(item.ownerRole),
              <div key="d">
                <span className={item.overdue ? "erp-bad" : undefined}>
                  {item.dueAt ? when(item.dueAt) : "No due time"}
                </span>
                <div className="erp-dim">
                  {item.overdue ? "Overdue" : item.since && `Waiting since ${dayTime(item.since)}`}
                </div>
              </div>,
              <Link
                key="go"
                href={item.href}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                Open
              </Link>,
            ],
          }))}
      />
    </>
  );
}

function Results({ query, onClear }: { query: string; onClear: () => void }) {
  const load = useLoad<Found>(`erp/search?q=${encodeURIComponent(query)}`);
  return (
    <>
      <div className="erp-row">
        <Act onClick={onClear}>Back to the to-do list</Act>
        {load.data?.more && (
          <span className="erp-dim">Showing the newest 20. Type more to narrow it down.</span>
        )}
      </div>
      <DataTable
        title={`Cases for “${query}”`}
        load={load}
        empty="No case found."
        head={["Case", "Customer", "Service", "Technician", "Serial / invoice", "Status"]}
        rows={load.data?.data.map((row) => ({
          key: row._id,
          cells: [
            <div key="c">
              <Link href={`/admin/erp?bookingId=${row._id}`}>{shortId(row._id)}</Link>
              <div className="erp-dim">{when(row.createdAt)}</div>
            </div>,
            <div key="u">
              {row.userId?.fullName || "No name"}
              <div className="erp-dim">{row.contactPhone || row.userId?.phone}</div>
            </div>,
            refName(row.serviceId),
            refName(row.technicianId),
            [row.productDetails?.serialNumber, row.jobDetails?.invoiceNumber]
              .filter(Boolean)
              .join(", ") || "—",
            <Badge key="s" code={row.status} />,
          ],
        }))}
      />
    </>
  );
}

const DUE_FIELDS = (initial?: string): FormField[] => [
  { name: "day", label: "Due on", type: "date", initial: initial ? istDay(initial) : istDay() },
  {
    name: "time",
    label: "Due at",
    type: "time",
    initial: initial
      ? new Date(initial).toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "18:00",
  },
];
const OWNER_FIELD = (initial = "SUPPORT"): FormField => ({
  name: "ownerRole",
  label: "Team that must do it",
  type: "select",
  options: OWNERS.map((r) => ({ value: r.value, label: r.label })),
  initial,
});

function Case({ id }: { id: string }) {
  const { user } = useAuth();
  const load = useLoad<Timeline>(`erp/case-timeline?bookingId=${encodeURIComponent(id)}`);
  const ready = useLoad<Ready>(`erp/readiness?bookingId=${encodeURIComponent(id)}`);
  const { ask, send, ui } = useActions(load.reload);
  const data = load.data;
  const canPromise = hasRole(user, "SUPPORT");
  const canUpdate = hasRole(user, "SUPPORT", "DISPATCH", "STORES", "FINANCE", "SUPERVISOR");
  if (load.error)
    return (
      <>
        <Notice bad>{load.error}</Notice>
        <Link href="/admin/erp" className="erp-back">
          <Icon name="arrow_back" />
          To-do list
        </Link>
      </>
    );
  const addPromise = () =>
    ask({
      title: "Add a promise",
      note: "Write down what the customer was told, who must do it, and by when.",
      fields: [
        {
          name: "type",
          label: "Kind",
          type: "select",
          options: PROMISE_TYPES.map((value) => ({ value, label: words(value) })),
        },
        { name: "description", label: "What was promised", type: "textarea" },
        OWNER_FIELD(),
        ...DUE_FIELDS(),
      ],
      confirm: "Add promise",
      submit: (v) =>
        send("POST", "case-promises", {
          bookingId: id,
          type: v.type,
          description: v.description,
          ownerRole: v.ownerRole,
          dueAt: istMoment(v.day, v.time),
        }),
    });
  return (
    <>
      <div className="erp-head">
        <div>
          <Link href="/admin/erp" className="erp-back">
            <Icon name="arrow_back" />
            To-do list
          </Link>
          <h2>
            Case {shortId(id)}
            {data && <Badge code={data.booking.status} />}
          </h2>
        </div>
        <div className="erp-row">
          {hasRole(user, "DISPATCH") && (
            <Link
              href={`/admin/schedule?booking=${id}${data?.booking.scheduledStart ? `&date=${istDay(data.booking.scheduledStart)}` : ""}`}
              className="admin-btn admin-btn-secondary admin-btn-sm"
            >
              Open schedule
            </Link>
          )}
          <Link
            href={`/admin/bookings/${id}`}
            className="admin-btn admin-btn-secondary admin-btn-sm"
          >
            Open booking
          </Link>
        </div>
      </div>
      {ui}
      <Cards
        items={[
          { label: "Service", value: refName(data?.booking.serviceId) },
          {
            label: "Customer phone",
            value: data?.booking.contactPhone ? (
              <a href={`tel:${data.booking.contactPhone}`}>{data.booking.contactPhone}</a>
            ) : (
              "—"
            ),
          },
          {
            label: "Technician",
            value: refName(data?.booking.technicianId),
            note: data?.booking.scheduledStart && `Planned ${when(data.booking.scheduledStart)}`,
          },
          {
            label: "Ready to go",
            value: ready.data ? (ready.data.ready ? "Yes" : "No") : "—",
            note: ready.data?.blockers?.join(". "),
          },
        ]}
      />
      {!!ready.data?.shortlist?.length && (
        <DataTable
          title="Technicians who could take it"
          empty=""
          head={["Technician", "Why"]}
          rows={ready.data.shortlist.map((t) => ({
            key: t.technicianId,
            cells: [
              <strong key="n">{t.name || shortId(t.technicianId)}</strong>,
              t.why?.join(", ") || "—",
            ],
          }))}
        />
      )}
      <DataTable
        title="Promises"
        action={
          canPromise && (
            <Act main onClick={addPromise}>
              Add promise
            </Act>
          )
        }
        load={load}
        empty="No promises on this case."
        head={["Promise", "Team", "Due", "Calls and messages", "Status", ""]}
        rows={data?.promises.map((p) => ({
          key: p._id,
          cells: [
            <div key="p">
              <strong>{words(p.type)}</strong>
              <div>{p.description}</div>
              {p.resolution && <div className="erp-dim">Result: {p.resolution}</div>}
            </div>,
            roleLabel(p.ownerRole),
            <div key="d">
              {when(p.dueAt)}
              {p.status === "PENDING" && p.dueAt && new Date(p.dueAt) < new Date() && (
                <div className="erp-bad">Overdue</div>
              )}
            </div>,
            p.contacts?.length
              ? p.contacts.map((c, i) => (
                  <div key={i}>
                    {when(c.at)}: {words(c.channel)}, {words(c.outcome).toLowerCase()}{" "}
                    {c.note && `(${c.note})`}
                  </div>
                ))
              : "None",
            <Badge key="s" code={p.status} />,
            canUpdate && p.status === "PENDING" && (
              <div className="erp-row" key="a">
                <Act
                  onClick={() =>
                    ask({
                      title: "Log a call or message",
                      fields: [
                        {
                          name: "channel",
                          label: "How",
                          type: "select",
                          options: [
                            { value: "CALL", label: "Phone call" },
                            { value: "WHATSAPP", label: "WhatsApp" },
                            { value: "SMS", label: "SMS" },
                            { value: "EMAIL", label: "Email" },
                          ],
                        },
                        {
                          name: "outcome",
                          label: "Result",
                          type: "select",
                          options: [
                            { value: "REACHED", label: "Reached the customer" },
                            { value: "NO_ANSWER", label: "No answer" },
                            { value: "WRONG_NUMBER", label: "Wrong number" },
                          ],
                        },
                        { name: "note", label: "Note", type: "textarea", optional: true },
                      ],
                      confirm: "Save",
                      submit: (v) =>
                        send("POST", `case-promises/${p._id}/contacts`, {
                          ...v,
                          note: v.note || undefined,
                        }),
                    })
                  }
                >
                  Log contact
                </Act>
                <Act
                  onClick={() =>
                    ask({
                      title: "Change the team or time",
                      fields: [OWNER_FIELD(p.ownerRole), ...DUE_FIELDS(p.dueAt)],
                      confirm: "Save",
                      submit: (v) =>
                        send("PATCH", `case-promises/${p._id}`, {
                          ownerRole: v.ownerRole,
                          dueAt: istMoment(v.day, v.time),
                        }),
                    })
                  }
                >
                  Change
                </Act>
                <Act
                  main
                  onClick={() =>
                    ask({
                      title: "Promise kept?",
                      fields: [{ name: "resolution", label: "What was done", type: "textarea" }],
                      confirm: "Mark as done",
                      done: "Promise done.",
                      submit: (v) =>
                        send("PATCH", `case-promises/${p._id}`, {
                          status: "RESOLVED",
                          resolution: v.resolution,
                        }),
                    })
                  }
                >
                  Done
                </Act>
              </div>
            ),
          ],
        }))}
      />
      {data && (
        <section className="erp-section">
          <div className="erp-section-head">
            <h3>Everything that happened</h3>
          </div>
          <ol className="erp-timeline">
            {data.events.map((event, index) => (
              <li key={`${event.at}-${index}`}>
                <Icon name={EVENT_ICONS[event.kind] ?? "edit_note"} />
                <strong>{event.title}</strong>
                <time dateTime={event.at}>{when(event.at)}</time>
                {event.detail && <p className="erp-dim">{event.detail}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
