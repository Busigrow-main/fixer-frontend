"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  DOCUMENTS,
  PASS_SCORE,
  REJECT_REASONS,
  STAGE_LABEL,
  age,
  answerText,
  nextMove,
} from "@/app/lib/hiring-admin";
import type { ApplicationDetail } from "@/app/lib/hiring-admin";
import { fromRupees, istDay, when } from "@/app/lib/erp";
import { Act, Badge, Icon, Loading, Notice, useActions, useLoad } from "../../components/erp-ui";

export default function ApplicantPage() {
  const { id } = useParams<{ id: string }>();
  const load = useLoad<ApplicationDetail>(`admin/hiring/${id}`);
  return (
    <div className="erp-stack">
      <Link className="erp-back" href="/admin/hiring">
        <Icon name="arrow_back" /> All applicants
      </Link>
      {load.error ? (
        <Notice bad>{load.error}</Notice>
      ) : load.data ? (
        <Applicant person={load.data} reload={load.reload} />
      ) : (
        <Loading />
      )}
    </div>
  );
}

function Applicant({ person, reload }: { person: ApplicationDetail; reload: () => Promise<void> }) {
  const router = useRouter();
  const { ask, run, send, busy, ui } = useActions(reload);
  const path = `admin/hiring/${person._id}`;
  const { about, address, skills, experience, work } = person;
  const phone = String(about.phone);
  const next = nextMove(person);
  const pay = Number(work.expectedPay);

  const move = () => {
    if (!next) return;
    if (next.to !== "SELECTED")
      return void run(() => send("POST", `${path}/move`, { to: next.to }), `${next.label}: done.`);
    ask({
      title: `Add ${about.fullName} as a technician?`,
      note: "They join Technicians as Fixxer staff and can be given jobs at once. Bank details are added on the technician page.",
      fields: [],
      confirm: "Add as technician",
      done: "Added to Technicians.",
      submit: () => send("POST", `${path}/move`, { to: "SELECTED" }),
    });
  };

  return (
    <>
      {ui}
      <section className="erp-panel">
        <div className="erp-row erp-between">
          <div>
            <div className="erp-row">
              <h2 style={{ fontSize: 22, fontWeight: 800 }}>{answerText(about.fullName)}</h2>
              <Badge code={person.status === "SELECTED" ? "ACTIVE" : person.status}>
                {STAGE_LABEL[person.status]}
              </Badge>
            </div>
            <p className="erp-dim">
              {person.number}, applied {when(person.submittedAt)}
            </p>
          </div>
          <div className="erp-row">
            <a className="admin-btn admin-btn-sm admin-btn-secondary" href={`tel:+91${phone}`}>
              Call {phone}
            </a>
            {about.whatsapp === true && (
              <a
                className="admin-btn admin-btn-sm admin-btn-secondary"
                href={`https://wa.me/91${phone}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            )}
            {next && (
              <Act main disabled={busy || !!next.blocked} onClick={move}>
                {next.label}
              </Act>
            )}
            {person.technicianId && (
              <Link
                className="admin-btn admin-btn-sm admin-btn-primary"
                href={`/admin/technicians/${person.technicianId}`}
              >
                Open technician
              </Link>
            )}
          </div>
        </div>
        {next?.blocked && <p className="erp-warn">{next.blocked}</p>}
        {person.rejectReason && <p className="erp-bad">Rejected: {person.rejectReason}</p>}
      </section>

      <div className="erp-cols">
        <div className="erp-stack">
          <Facts
            title="Skills and experience"
            items={[
              ["Appliances", answerText(skills.appliances)],
              ["Can do alone", answerText(skills.work)],
              [
                "Brands",
                [skills.brands, skills.otherBrand]
                  .flat()
                  .filter((brand) => typeof brand === "string" && brand)
                  .join(", ") || "Not given",
              ],
              ["Experience", answerText(experience.years)],
              [
                "Last workplace",
                [experience.lastWorkplace, experience.lastRole].filter(Boolean).join(", ") ||
                  "Not given",
              ],
              ["Authorised service centre", answerText(experience.serviceCentre ?? false)],
              ["Education", answerText(experience.education)],
              ["Certificates", answerText(experience.certificates)],
              ["Tools", answerText(work.tools)],
              ["About their work", answerText(experience.summary)],
            ]}
          />
          <Facts
            title="Personal details"
            items={[
              [
                "Age",
                about.dob ? `${age(String(about.dob), istDay(new Date()))} years` : "Not given",
              ],
              [
                "Address",
                [address.house, address.area, address.city, address.state, address.pincode].join(
                  ", ",
                ),
              ],
              ["Email", answerText(about.email || person.accountEmail)],
              ["Languages", answerText(about.languages)],
              ["Can travel", answerText(address.travel)],
              ["Two-wheeler", answerText(address.twoWheeler ?? false)],
              ["Driving licence", answerText(address.licence ?? false)],
              ["Has", answerText(work.has)],
              ["Wants to work", answerText(work.joinAs)],
              ["Can start", answerText(work.startWhen)],
              ["Expected pay", pay ? `${fromRupees(pay)} a month` : "Not given"],
              [
                "Reference",
                [experience.referenceName, experience.referencePhone].filter(Boolean).join(", ") ||
                  "Not given",
              ],
              ["Heard from", answerText(work.heardFrom)],
            ]}
          />
        </div>

        <div className="erp-stack">
          {next && (
            <Checks
              key={`${person.skillScore}|${person.documents.join()}`}
              person={person}
              busy={busy}
              onSave={(body) => void run(() => send("PUT", `${path}/checks`, body))}
            />
          )}
          <section className="erp-section">
            <div className="erp-section-head">
              <h3>Notes and history</h3>
              <Act
                onClick={() =>
                  ask({
                    title: "Add a note",
                    note: "Only admins see notes. They cannot be changed later.",
                    fields: [{ name: "text", label: "Note", type: "textarea" }],
                    confirm: "Save note",
                    submit: (values) => send("POST", `${path}/notes`, values),
                  })
                }
              >
                Add note
              </Act>
            </div>
            <ul className="erp-timeline">
              {person.history.toReversed().map((entry) => (
                <li key={`${entry.at}${entry.text}`}>
                  <Icon name={entry.note ? "sticky_note_2" : "history"} />
                  <strong>{entry.text}</strong>
                  <time dateTime={entry.at}>{when(entry.at)}</time>
                  <p className="erp-dim">{entry.note ? `Note by ${entry.by}` : entry.by}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="erp-panel">
            <h3>{next ? "Not moving forward?" : "More"}</h3>
            <div className="erp-row">
              {next && (
                <Act
                  onClick={() =>
                    ask({
                      title: `Reject ${about.fullName}?`,
                      note: "No message is sent. You can open the application again later.",
                      fields: [
                        {
                          name: "reason",
                          label: "Reason",
                          type: "select",
                          options: REJECT_REASONS.map((value) => ({ value, label: value })),
                        },
                      ],
                      confirm: "Reject",
                      danger: true,
                      done: "Rejected.",
                      submit: (values) => send("POST", `${path}/reject`, values),
                    })
                  }
                >
                  Reject
                </Act>
              )}
              {person.status === "REJECTED" && (
                <Act
                  disabled={busy}
                  onClick={() => void run(() => send("POST", `${path}/reopen`), "Opened again.")}
                >
                  Open again
                </Act>
              )}
              <Act
                onClick={() =>
                  ask({
                    title: `Delete ${about.fullName}'s application?`,
                    note: "Use this when the person asks. Their answers, notes and history are gone for good. A technician record already created stays.",
                    fields: [],
                    confirm: "Delete for good",
                    danger: true,
                    submit: async () => {
                      await send("DELETE", path);
                      router.replace("/admin/hiring");
                    },
                  })
                }
              >
                Delete application
              </Act>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function Facts({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <section className="erp-panel">
      <h3>{title}</h3>
      <dl className="erp-fields" style={{ alignItems: "start" }}>
        {items.map(([label, value]) => (
          <div key={label} style={{ minWidth: 0, overflowWrap: "anywhere" }}>
            <dt className="erp-dim">{label}</dt>
            <dd style={{ fontSize: 14, lineHeight: 1.5 }}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Checks({
  person,
  busy,
  onSave,
}: {
  person: ApplicationDetail;
  busy: boolean;
  onSave: (body: { skillScore?: number; documents?: string[] }) => void;
}) {
  const [score, setScore] = useState(String(person.skillScore ?? ""));
  const [documents, setDocuments] = useState(person.documents);
  const scoreChanged = score !== String(person.skillScore ?? "") && score !== "";
  const documentsChanged = documents.join() !== person.documents.join();
  return (
    <form
      className="erp-panel"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({
          ...(scoreChanged && { skillScore: Number(score) }),
          ...(documentsChanged && { documents }),
        });
      }}
    >
      <h3>Skill test and documents</h3>
      <label>
        <span className="admin-label">Skill test score out of 10 ({PASS_SCORE} to pass)</span>
        <input
          className="admin-input"
          style={{ width: 110 }}
          type="number"
          min={0}
          max={10}
          value={score}
          onChange={(event) => setScore(event.target.value)}
        />
      </label>
      <fieldset>
        <legend className="admin-label">Documents, checked in person</legend>
        {DOCUMENTS.map((document) => (
          <label key={document.value} className="erp-check">
            <input
              type="checkbox"
              checked={documents.includes(document.value)}
              onChange={() =>
                setDocuments((now) =>
                  now.includes(document.value)
                    ? now.filter((one) => one !== document.value)
                    : [...now, document.value],
                )
              }
            />
            {document.label}
            {document.must && <span className="erp-dim">needed before joining</span>}
          </label>
        ))}
      </fieldset>
      <div className="erp-row">
        <button
          className="admin-btn admin-btn-primary admin-btn-sm"
          disabled={busy || !(scoreChanged || documentsChanged)}
        >
          Save checks
        </button>
      </div>
    </form>
  );
}
