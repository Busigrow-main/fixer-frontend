"use client";

import { Suspense, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { JOIN_PATH, JOIN_URL } from "@/app/lib/hiring";
import type { HiringForm, Level } from "@/app/lib/hiring";
import {
  APPLICATION_STAGES,
  QUESTION_LABELS,
  STAGE_LABEL,
  TICK_ONLY_QUESTIONS,
  applicationsPath,
} from "@/app/lib/hiring-admin";
import type { ApplicationRow } from "@/app/lib/hiring-admin";
import { dayTime } from "@/app/lib/erp";
import {
  Act,
  Badge,
  DataTable,
  Filter,
  IconAct,
  Loading,
  Notice,
  PageHead,
  Tabs,
  useActions,
  useLoad,
  useTab,
} from "../components/erp-ui";

const TABS = [
  { value: "applications" as const, label: "Applications" },
  { value: "settings" as const, label: "Form settings" },
];

export default function HiringPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Hiring />
    </Suspense>
  );
}

function Hiring() {
  const tab = useTab(TABS);
  return (
    <div className="erp-stack">
      <PageHead
        title="Technician hiring"
        note="People who applied on the website, from the first call to joining the team."
      />
      <Tabs tabs={TABS} value={tab} />
      {tab === "applications" ? <Applications /> : <Settings />}
    </div>
  );
}

type List = {
  data: ApplicationRow[];
  total: number;
  pageSize: number;
  counts: Record<string, number>;
  unsent: number;
};

function Applications() {
  const [stage, setStage] = useState("");
  const [search, setSearch] = useState("");
  const [appliance, setAppliance] = useState("");
  const [page, setPage] = useState(1);
  const form = useLoad<HiringForm>("hiring/form");
  const load = useLoad<List>(applicationsPath({ stage, q: search, appliance, page }));
  // Keep the counts on screen while another stage loads.
  const [counts, setCounts] = useState<Record<string, number>>({});
  if (load.data && load.data.counts !== counts) setCounts(load.data.counts);
  const sum = Object.values(counts).reduce((a, b) => a + b, 0);
  const pages = Math.ceil((load.data?.total ?? 0) / (load.data?.pageSize ?? 1));

  return (
    <>
      <Filter
        label="Stage"
        value={stage}
        onChange={(value) => {
          setStage(value);
          setPage(1);
        }}
        options={[
          { value: "", label: `All ${sum}` },
          ...APPLICATION_STAGES.map((value) => ({
            value: value as string,
            label: `${STAGE_LABEL[value]} ${counts[value] ?? 0}`,
          })),
        ]}
      />
      <form
        className="erp-row"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          setSearch(String(new FormData(event.currentTarget).get("q")).trim());
          setPage(1);
        }}
      >
        <input
          className="admin-input"
          name="q"
          type="search"
          maxLength={80}
          style={{ width: 280 }}
          aria-label="Search by name, mobile, area or number"
          placeholder="Name, mobile, area or FT number"
        />
        <button className="admin-btn admin-btn-secondary admin-btn-sm">Search</button>
        <select
          className="admin-input"
          style={{ width: 190 }}
          aria-label="Appliance"
          value={appliance}
          onChange={(event) => {
            setAppliance(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All appliances</option>
          {form.data?.choices.appliances.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </form>
      <DataTable
        load={load}
        empty={
          stage || search || appliance
            ? "No applicants match. Clear the search or choose another stage."
            : "No applications yet. Share the form link from Form settings."
        }
        head={["Applicant", "Stage", "Appliances", "Experience", "Area", "Applied"]}
        rows={load.data?.data.map((row) => ({
          key: row._id,
          cells: [
            <div key="n">
              <Link href={`/admin/hiring/${row._id}`}>{row.about.fullName}</Link>
              <div className="erp-dim">
                {row.number}, {row.about.phone}
              </div>
            </div>,
            <StageBadge key="s" stage={row.status} />,
            row.skills.appliances.join(", "),
            row.experience.years,
            [row.address.area, row.address.city].filter(Boolean).join(", "),
            dayTime(row.submittedAt),
          ],
        }))}
      />
      {pages > 1 && (
        <div className="erp-row">
          <Act disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Act>
          <span className="erp-dim">
            Page {page} of {pages}
          </span>
          <Act disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </Act>
        </div>
      )}
      {!!load.data?.unsent && (
        <p className="erp-dim">
          {load.data.unsent === 1
            ? "1 person has started the form but not sent it."
            : `${load.data.unsent} people have started the form but not sent it.`}{" "}
          Their details stay private until they send it.
        </p>
      )}
    </>
  );
}

const TONE: Record<string, string> = { SELECTED: "ACTIVE", REJECTED: "REJECTED", NEW: "PENDING" };
function StageBadge({ stage }: { stage: ApplicationRow["status"] }) {
  return <Badge code={TONE[stage] ?? stage}>{STAGE_LABEL[stage]}</Badge>;
}

function Settings() {
  const load = useLoad<HiringForm>("hiring/form");
  // Kept here: the form below starts afresh after every save.
  const { run, send, busy, ui } = useActions(load.reload);
  if (load.error) return <Notice bad>{load.error}</Notice>;
  if (!load.data) return <Loading />;
  return (
    <>
      {ui}
      <SettingsForm
        key={JSON.stringify(load.data)}
        saved={load.data}
        busy={busy}
        onSave={(body) =>
          void run(() => send("PUT", "admin/hiring/settings", body), "Form settings saved.")
        }
      />
    </>
  );
}

function SettingsForm({
  saved,
  busy,
  onSave,
}: {
  saved: HiringForm;
  busy: boolean;
  onSave: (body: unknown) => void;
}) {
  const [open, setOpen] = useState(saved.open);
  const [questions, setQuestions] = useState(saved.questions);
  const [appliances, setAppliances] = useState(saved.choices.appliances);
  const [brands, setBrands] = useState(saved.choices.brands);
  const [copied, setCopied] = useState(false);
  return (
    <>
      <section className="erp-panel">
        <h3>Shareable link</h3>
        <p className="erp-dim">
          Send this on WhatsApp, or print the QR code for a shop or notice board.
        </p>
        <div className="erp-row">
          <input
            className="admin-input"
            style={{ width: 260 }}
            readOnly
            aria-label="Form link"
            value={JOIN_URL}
            onFocus={(event) => event.target.select()}
          />
          <Act
            onClick={() => {
              navigator.clipboard.writeText(JOIN_URL).then(
                () => setCopied(true),
                () => setCopied(false),
              );
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </Act>
          <a
            className="admin-btn admin-btn-sm admin-btn-secondary"
            href={`https://wa.me/?text=${encodeURIComponent(`Fixxer is hiring technicians. Apply here: ${JOIN_URL}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Share on WhatsApp
          </a>
          <a className="admin-btn admin-btn-sm admin-btn-secondary" href="/join-qr.svg" download>
            Download QR code
          </a>
          <a
            className="admin-btn admin-btn-sm admin-btn-secondary"
            href={JOIN_PATH}
            target="_blank"
          >
            Open form
          </a>
        </div>
      </section>
      <form
        className="erp-stack"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({ open, questions, appliances, brands });
        }}
      >
        <section className="erp-panel">
          <h3>Form status</h3>
          <label className="erp-check">
            <input
              type="checkbox"
              checked={open}
              onChange={(event) => setOpen(event.target.checked)}
            />
            <strong>Accept new applications</strong>
            <span className="erp-dim">
              {open
                ? "Anyone with the link can apply, and the home page says you are hiring."
                : "Visitors see “We are not hiring right now”. The home page banner is hidden."}
            </span>
          </label>
        </section>
        <div className="erp-cols">
          <section className="erp-panel">
            <h3>Questions</h3>
            <p className="erp-dim">
              Name, mobile, date of birth, address, appliances, experience, education and consent
              are always asked.
            </p>
            {Object.entries(QUESTION_LABELS).map(([name, label]) => (
              <label key={name} className="erp-row erp-between">
                <span>{label}</span>
                <select
                  className="admin-input"
                  style={{ width: 130 }}
                  value={questions[name]}
                  onChange={(event) =>
                    setQuestions({ ...questions, [name]: event.target.value as Level })
                  }
                >
                  {!TICK_ONLY_QUESTIONS.includes(name) && (
                    <option value="REQUIRED">Required</option>
                  )}
                  <option value="OPTIONAL">Optional</option>
                  <option value="HIDDEN">Hidden</option>
                </select>
              </label>
            ))}
          </section>
          <div className="erp-stack">
            <ListEditor
              title="Appliances to choose from"
              list={appliances}
              onChange={setAppliances}
            />
            <ListEditor title="Brands to choose from" list={brands} onChange={setBrands} />
          </div>
        </div>
        <div className="erp-row">
          <button
            className="admin-btn admin-btn-primary admin-btn-sm"
            disabled={busy || !appliances.length}
          >
            {busy ? "Saving…" : "Save settings"}
          </button>
          {!appliances.length && <span className="erp-bad">Keep at least one appliance.</span>}
        </div>
      </form>
    </>
  );
}

function ListEditor({
  title,
  list,
  onChange,
}: {
  title: string;
  list: string[];
  onChange: (list: string[]) => void;
}) {
  const [text, setText] = useState("");
  const add = () => {
    const name = text.trim();
    if (name && !list.some((one) => one.toLowerCase() === name.toLowerCase()))
      onChange([...list, name]);
    setText("");
  };
  return (
    <section className="erp-panel">
      <h3>{title}</h3>
      <div className="erp-row">
        {list.map((name) => (
          <span key={name} className="erp-chip">
            {name}
            <IconAct
              icon="close"
              label={`Remove ${name}`}
              onClick={() => onChange(list.filter((one) => one !== name))}
            />
          </span>
        ))}
      </div>
      <div className="erp-row" style={{ flexWrap: "nowrap" }}>
        <input
          className="admin-input"
          aria-label={`Add to ${title.toLowerCase()}`}
          placeholder="Add a name"
          maxLength={40}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            add();
          }}
        />
        <Act disabled={!text.trim()} onClick={add}>
          Add
        </Act>
      </div>
    </section>
  );
}
