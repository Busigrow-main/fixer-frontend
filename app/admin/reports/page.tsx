"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";
import { dayTime, fromPaise, hasRole, istDay, refName, shortId, when } from "@/app/lib/erp";
import {
  Act,
  Cards,
  DataTable,
  Notice,
  PageHead,
  Icon,
  Loading,
  Tabs,
  num,
  useTab,
  useActions,
  useLoad,
} from "../components/erp-ui";

type Report = {
  totals: {
    jobs: number;
    revenuePaise: number;
    refundPaise: number;
    partsPaise: number;
    technicianPaise: number;
    expensePaise: number;
    contributionPaise: number;
    otherPayPaise: number | null;
    stockLossPaise: number | null;
    supplierCreditPaise: number | null;
    profitPaise: number;
    partsWithoutCost: number;
  };
  outcomes: {
    firstTimeFixShare: number | null;
    correctiveJobs: number;
    overduePromises: number;
    contributionPerJobPaise: number | null;
    technicianPerHourMedianPaise: number | null;
    technicianPerHourP25Paise: number | null;
    jobsWithoutTimes: number;
  };
  technicians: {
    technicianId: string;
    name: string | null;
    jobs: number;
    hours: number;
    perHourPaise: number;
  }[];
  jobs: {
    bookingId: string;
    paidAt: string;
    revenuePaise: number;
    refundPaise: number;
    partsPaise: number;
    technicianPaise: number;
    expensePaise: number;
    contributionPaise: number;
    partsWithoutCost: number;
  }[];
};
type CloseReport = {
  date: string;
  counts: Record<string, number>;
  cashInHand: { technicianName: string; total: number }[];
  signed: {
    signedBy?: { fullName?: string };
    signedAt: string;
    openItems: number;
    note?: string;
  } | null;
};

const TABS = [
  { value: "close" as const, label: "Daily close" },
  { value: "profit" as const, label: "Profit" },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const profit = hasRole(user, "FINANCE", "BRANCH_OWNER");
  const tab = useTab(profit ? TABS : TABS.slice(0, 1));
  return (
    <div className="erp-stack">
      <PageHead
        title="Daily close and profit"
        note="Check and sign each day, and see what repair jobs really earned."
      />
      {profit && <Tabs value={tab} tabs={TABS} />}
      {tab === "close" ? <Close canSign={profit} /> : <Profit />}
    </div>
  );
}

const CHECKS: { key: string; label: string; href: string }[] = [
  { key: "cashInHand", label: "Technicians still holding cash", href: "/admin/money" },
  { key: "cashHandovers", label: "Cash handovers not accepted, or short", href: "/admin/money" },
  { key: "unmatchedBankLines", label: "Bank lines not matched", href: "/admin/money?tab=bank" },
  { key: "payoutIssues", label: "Failed payouts", href: "/admin/settlements" },
  {
    key: "earningsNotInSettlement",
    label: "Earnings not in a settlement",
    href: "/admin/settlements",
  },
  {
    key: "stockNotReturned",
    label: "Parts given out and not used or returned",
    href: "/admin/part-requests",
  },
  { key: "pendingPromises", label: "Promises still open", href: "/admin/erp" },
];

function Close({ canSign }: { canSign: boolean }) {
  const [day, setDay] = useState(istDay());
  const load = useLoad<CloseReport>(`erp/close?date=${day}`);
  const { ask, send, ui } = useActions(load.reload);
  const data = load.data;
  const open = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;
  return (
    <>
      {ui}
      <div className="erp-row erp-between">
        <input
          className="admin-input"
          style={{ width: "auto" }}
          type="date"
          aria-label="Day"
          max={istDay()}
          value={day}
          onChange={(event) => event.target.value && setDay(event.target.value)}
        />
        {data && !data.signed && canSign && (
          <Act
            main
            onClick={() =>
              ask({
                title: `Sign off ${dayTime(data.date)}?`,
                note: open
                  ? `${open} item(s) are still open. Write why the day can close anyway. A day is signed once.`
                  : "Everything is closed. A day is signed once.",
                fields: [{ name: "note", label: "Note", type: "textarea", optional: !open }],
                confirm: "Sign off",
                done: "Day signed off.",
                submit: (v) =>
                  send("POST", "erp/close/sign", { date: data.date, note: v.note || undefined }),
              })
            }
          >
            Sign off this day
          </Act>
        )}
      </div>
      {data?.signed && (
        <Notice>
          Signed by {refName(data.signed.signedBy)} on {when(data.signed.signedAt)} with{" "}
          {data.signed.openItems} open item(s). {data.signed.note}
        </Notice>
      )}
      {load.error && <Notice bad>{load.error}</Notice>}
      {load.loading && <Loading />}
      {data && (
        <ul className="erp-checks">
          {CHECKS.map((check) => {
            const count = data.counts[check.key] ?? 0;
            return (
              <li key={check.key}>
                <span className={count ? "erp-warn" : "erp-good"}>
                  <Icon name={count ? "error" : "check_circle"} />
                </span>
                <div>
                  {check.label}
                  {check.key === "cashInHand" &&
                    data.cashInHand.map((row) => (
                      <div className="erp-dim" key={row.technicianName}>
                        {row.technicianName}: {fromPaise(row.total)}
                      </div>
                    ))}
                </div>
                {count ? (
                  <>
                    <strong>{count} open</strong>
                    <Link href={check.href} className="admin-btn admin-btn-secondary admin-btn-sm">
                      Open
                    </Link>
                  </>
                ) : (
                  <span className="erp-dim">Clear</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Profit() {
  const today = istDay();
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`);
  const [to, setTo] = useState(today);
  const load = useLoad<Report>(from && to ? `erp/report?from=${from}&to=${to}` : null);
  const data = load.data;
  const t = data?.totals;
  const o = data?.outcomes;
  const steps: [string, number | null | undefined][] = t
    ? [
        ["Billed before GST", t.revenuePaise],
        ["Refunds", -t.refundPaise],
        ["Parts at cost", -t.partsPaise],
        ["Technician pay for jobs", -t.technicianPaise],
        ["Travel, revisits and other job costs", -t.expensePaise],
        ["Left from jobs", t.contributionPaise],
        ["Salaries and pay outside jobs", t.otherPayPaise == null ? null : -t.otherPayPaise],
        ["Stock lost or thrown away", t.stockLossPaise == null ? null : -t.stockLossPaise],
        ["Money back from suppliers", t.supplierCreditPaise],
        ["Profit", t.profitPaise],
      ]
    : [];
  return (
    <>
      <div className="erp-row">
        <input
          className="admin-input"
          style={{ width: "auto" }}
          type="date"
          aria-label="From"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <span>to</span>
        <input
          className="admin-input"
          style={{ width: "auto" }}
          type="date"
          aria-label="To"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <span className="erp-dim">
          Repair jobs only. Shop orders, rent and office costs are not included.
        </span>
      </div>
      {!!t?.partsWithoutCost && (
        <Notice bad>
          {t.partsWithoutCost} part(s) used have no purchase cost, so the profit shown is too high.
        </Notice>
      )}
      {data && t && o && (
        <Cards
          items={[
            { label: "Jobs", value: t.jobs },
            { label: "Profit", value: fromPaise(t.profitPaise) },
            { label: "Left per job", value: fromPaise(o.contributionPerJobPaise) },
            {
              label: "Fixed on the first visit",
              value:
                o.firstTimeFixShare == null ? "—" : `${Math.round(o.firstTimeFixShare * 100)}%`,
            },
            { label: "Jobs that came back", value: o.correctiveJobs },
            { label: "Late promises", value: o.overduePromises },
            {
              label: "Technician pay per hour",
              value: fromPaise(o.technicianPerHourMedianPaise),
              note: [
                o.technicianPerHourP25Paise != null &&
                  `Half earn more. A quarter earn under ${fromPaise(o.technicianPerHourP25Paise)}.`,
                o.jobsWithoutTimes > 0 && `${o.jobsWithoutTimes} job(s) have no times.`,
              ]
                .filter(Boolean)
                .join(" "),
            },
          ]}
        />
      )}
      <div className="erp-cols">
        <DataTable
          title="How the profit adds up"
          load={load}
          empty=""
          head={["Line", num("Amount")]}
          rows={
            t &&
            steps
              .filter(([, value]) => value != null)
              .map(([label, value]) => {
                const total = label === "Profit" || label === "Left from jobs";
                return {
                  key: label,
                  cells: total
                    ? [
                        <strong key="l">{label}</strong>,
                        <strong key="v">{fromPaise(value)}</strong>,
                      ]
                    : [label, fromPaise(value || 0)],
                };
              })
          }
        />
        {data && (
          <DataTable
            title="Technicians"
            empty="No jobs with recorded times."
            head={["Technician", num("Jobs"), num("Hours on jobs"), num("Pay per hour")]}
            rows={data.technicians.map((row) => ({
              key: row.technicianId,
              cells: [
                row.name ?? shortId(row.technicianId),
                row.jobs,
                row.hours.toFixed(1),
                fromPaise(row.perHourPaise),
              ],
            }))}
          />
        )}
      </div>
      {data && (
        <DataTable
          title="Jobs, lowest first (up to 200)"
          empty="No paid jobs in this period."
          head={[
            "Job",
            num("Billed"),
            num("Refund"),
            num("Parts"),
            num("Technician"),
            num("Other costs"),
            num("Left"),
          ]}
          rows={data.jobs.map((job) => ({
            key: job.bookingId,
            cells: [
              <div key="j">
                <Link href={`/admin/bookings/${job.bookingId}`}>{shortId(job.bookingId)}</Link>
                <div className="erp-dim">{when(job.paidAt)}</div>
              </div>,
              fromPaise(job.revenuePaise),
              fromPaise(job.refundPaise),
              <div key="p">
                {fromPaise(job.partsPaise)}
                {job.partsWithoutCost > 0 && (
                  <div className="erp-dim">{job.partsWithoutCost} with no cost</div>
                )}
              </div>,
              fromPaise(job.technicianPaise),
              fromPaise(job.expensePaise),
              <strong
                key="c"
                style={job.contributionPaise < 0 ? { color: "var(--admin-error)" } : undefined}
              >
                {fromPaise(job.contributionPaise)}
              </strong>,
            ],
          }))}
        />
      )}
    </>
  );
}
