"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { DragEvent, FormEvent, ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { apiFetch } from "@/app/lib/api-client";
import { words } from "@/app/lib/erp";

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";

/** Load one API path (without /api/v1/). A null path loads nothing. */
export function useLoad<T>(path: string | null) {
  const { token } = useAuth();
  const [state, setState] = useState<{ path: string | null; data?: T; error?: string }>({
    path: null,
  });
  const latest = useRef(0);
  const reload = useCallback(async () => {
    if (!token || !path) return;
    const request = ++latest.current;
    try {
      const data = await apiFetch<T>(`/api/v1/${path}`, { token });
      if (request === latest.current) setState({ path, data });
    } catch (error) {
      if (request === latest.current) setState({ path, error: errorText(error) });
    }
  }, [token, path]);
  useEffect(() => {
    void Promise.resolve().then(reload);
  }, [reload]);
  const current = state.path === path;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: !!path && !current,
    reload,
  };
}

export type FormValues = Record<string, string>;
export type FormField = {
  name: string;
  label: string;
  type?:
    "text" | "number" | "date" | "month" | "time" | "password" | "textarea" | "select" | "part";
  options?: { value: string; label: string }[];
  initial?: string;
  optional?: boolean;
  hint?: string;
  min?: number;
  max?: number;
  /** Whole numbers unless set. */
  step?: string;
  show?: (values: FormValues) => boolean;
};
export type FormSpec = {
  title: string;
  note?: ReactNode;
  fields: FormField[];
  confirm: string;
  danger?: boolean;
  done?: string;
  /** `key` stays the same when a failed save is tried again, so nothing is saved twice. */
  submit: (values: FormValues, key: string) => Promise<unknown>;
};

/** One dialog for every ERP action, plus the message that follows it. */
export function useActions(onDone: () => unknown) {
  const { token } = useAuth();
  const [form, setForm] = useState<(FormSpec & { key: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);

  const send = useCallback(
    <T,>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) =>
      apiFetch<T>(`/api/v1/${path}`, { method, token, body }),
    [token],
  );
  // Good news leaves on its own; a problem stays until it is read.
  useEffect(() => {
    if (!message || message.bad) return;
    const timer = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [message]);
  const run = async (action: () => Promise<unknown>, done = "Saved.") => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ text: done });
      await onDone();
      return true;
    } catch (error) {
      setMessage({ text: errorText(error), bad: true });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const ask = (spec: FormSpec) => {
    setMessage(null);
    setForm({ ...spec, key: crypto.randomUUID() });
  };
  const ui = (
    <>
      {message && !form && (
        <div className="erp-toast">
          <Notice bad={message.bad}>{message.text}</Notice>
          <IconAct icon="close" label="Dismiss" onClick={() => setMessage(null)} />
        </div>
      )}
      {form && (
        <FormDialog
          key={form.key}
          form={form}
          busy={busy}
          error={message?.bad ? message.text : ""}
          onCancel={() => {
            setForm(null);
            setMessage(null);
          }}
          onSubmit={async (values) => {
            if (await run(() => form.submit(values, form.key), form.done)) setForm(null);
          }}
        />
      )}
    </>
  );
  return { send, run, ask, busy, ui };
}

/** Material Symbols, the icon set of the admin console. Always decorative. */
export function Icon({ name }: { name: string }) {
  return (
    <span className="material-symbols-outlined erp-icon" aria-hidden="true">
      {name}
    </span>
  );
}

export function Notice({ bad, children }: { bad?: boolean; children: ReactNode }) {
  return (
    <div
      role={bad ? "alert" : "status"}
      className={`erp-notice ${bad ? "erp-notice-bad" : "erp-notice-good"}`}
    >
      <Icon name={bad ? "error" : "check_circle"} />
      <div>{children}</div>
    </div>
  );
}

function FormDialog({
  form,
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  form: FormSpec;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (values: FormValues) => void;
}) {
  const id = useId();
  const box = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<FormValues>(() =>
    Object.fromEntries(form.fields.map((f) => [f.name, f.initial ?? f.options?.[0]?.value ?? ""])),
  );
  useEffect(() => {
    box.current?.showModal();
  }, []);
  const shown = form.fields.filter((field) => !field.show || field.show(values));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Hidden fields must not be sent.
    onSubmit(Object.fromEntries(shown.map((f) => [f.name, values[f.name].trim()])));
  };
  return (
    <dialog
      ref={box}
      className="admin-modal erp-dialog"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <form onSubmit={submit}>
        <div className="admin-modal-header">
          <h2 id={`${id}-title`}>{form.title}</h2>
        </div>
        <div className="admin-modal-body erp-stack">
          {form.note && <p className="erp-dim">{form.note}</p>}
          {shown.map((field) => (
            <Field
              key={field.name}
              id={`${id}-${field.name}`}
              field={field}
              value={values[field.name]}
              onChange={(value) => setValues((now) => ({ ...now, [field.name]: value }))}
            />
          ))}
          {error && <Notice bad>{error}</Notice>}
        </div>
        <div className="admin-modal-footer">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`admin-btn ${form.danger ? "admin-btn-danger" : "admin-btn-primary"}`}
            disabled={busy}
          >
            {busy ? "Saving…" : form.confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Field({
  id,
  field,
  value,
  onChange,
}: {
  id: string;
  field: FormField;
  value: string;
  onChange: (value: string) => void;
}) {
  const common = {
    id,
    required: !field.optional,
    value,
    className: "admin-input",
    "aria-describedby": field.hint ? `${id}-hint` : undefined,
  };
  return (
    <div>
      <label className="admin-label" htmlFor={id}>
        {field.label}
        {field.optional ? " (optional)" : ""}
      </label>
      {field.type === "select" ? (
        <select {...common} onChange={(event) => onChange(event.target.value)}>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea {...common} rows={2} onChange={(event) => onChange(event.target.value)} />
      ) : field.type === "part" ? (
        <PartPicker id={id} value={value} onChange={onChange} />
      ) : (
        <input
          {...common}
          type={field.type ?? "text"}
          min={field.min}
          max={field.max}
          step={field.type === "number" ? (field.step ?? "1") : undefined}
          autoComplete={field.type === "password" ? "new-password" : "off"}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {field.hint && (
        <small id={`${id}-hint`} className="erp-dim">
          {field.hint}
        </small>
      )}
    </div>
  );
}

export type StockPart = {
  _id: string;
  name: string;
  sku?: string;
  stock?: number;
  reservedStock?: number;
  quarantinedStock?: number;
  averageCostPaise?: number;
};

/** Search the parts list and pick one. The value is the part's id. */
export function PartPicker({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);
  const { data } = useLoad<{ data: StockPart[] }>(
    `admin/stock/levels?q=${encodeURIComponent(query)}`,
  );
  return (
    <div className="erp-row" style={{ flexWrap: "nowrap" }}>
      <input
        className="admin-input"
        type="search"
        aria-label="Search parts"
        placeholder="Search name or SKU"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onChange("");
        }}
      />
      <select
        id={id}
        className="admin-input"
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Choose a part</option>
        {data?.data.map((part) => (
          <option key={part._id} value={part._id}>
            {part.name} ({part.stock ?? 0} free)
          </option>
        ))}
      </select>
    </div>
  );
}

const TONES: Record<string, string> = {
  success: "APPROVED ACTIVE RECEIVED MATCHED ACCEPTED SUCCESS CREDITED REPLACED LOCKED RESOLVED",
  error: "REJECTED FAILED CANCELLED OVERDUE",
  warning: "OPEN PENDING DRAFT PROPOSED COUNTED ORDERED PARTIAL PARTIALLY_RECEIVED UNMATCHED",
};
export function Badge({ code, children }: { code: string; children?: ReactNode }) {
  const tone = Object.keys(TONES).find((key) => TONES[key].split(" ").includes(code)) ?? "ghost";
  return <span className={`admin-badge admin-badge-${tone}`}>{children ?? words(code)}</span>;
}

export function PageHead({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children?: ReactNode;
}) {
  return (
    <div className="erp-head">
      <div>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
      {children && <div className="erp-row">{children}</div>}
    </div>
  );
}

type Option<T extends string> = { value: T; label: string };

/** The page's open tab, kept in the address so a link or a reload opens the same one. */
export function useTab<T extends string>(tabs: Option<T>[]): T {
  const asked = useSearchParams().get("tab");
  return (tabs.find((tab) => tab.value === asked) ?? tabs[0]).value;
}

export function Tabs<T extends string>({ tabs, value }: { tabs: Option<T>[]; value: T }) {
  const path = usePathname();
  return (
    <nav className="erp-tabs" aria-label="Sections">
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          href={`${path}?tab=${tab.value}`}
          scroll={false}
          aria-current={tab.value === value ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/** Narrows the list below it. */
export function Filter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div className="erp-filter" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

export function Cards({
  items,
}: {
  items: { label: string; value: ReactNode; note?: ReactNode; bad?: boolean }[];
}) {
  return (
    <dl className="erp-stats">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd className={item.bad ? "erp-bad" : undefined}>{item.value}</dd>
          {item.note && <dd className="erp-dim">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

type Head = string | { label: string; num: true };
/** A column of amounts or counts, lined up on the right. */
export const num = (label: string): Head => ({ label, num: true });

/** A table that says when it is loading, failed or empty. On a phone each row becomes a card. */
export function DataTable({
  title,
  action,
  head,
  rows,
  empty,
  load,
}: {
  title?: string;
  action?: ReactNode;
  head: Head[];
  rows?: { key: string; cells: ReactNode[] }[];
  empty: string;
  load?: { loading: boolean; error?: string };
}) {
  const columns = head.map((h) => (typeof h === "string" ? { label: h, num: false } : h));
  const kind = (index: number) =>
    columns[index]?.num ? "erp-num" : columns[index]?.label ? undefined : "erp-end";
  return (
    <section className="erp-section">
      {(title || action) && (
        <div className="erp-section-head">
          {title ? <h3>{title}</h3> : <span />}
          {action}
        </div>
      )}
      {load?.error ? (
        <Notice bad>{load.error}</Notice>
      ) : load?.loading || !rows ? (
        <Loading />
      ) : rows.length === 0 ? (
        <div className="erp-empty">
          <Icon name="inbox" />
          {empty}
        </div>
      ) : (
        <div className="admin-table-wrap erp-table-wrap">
          <table className={`admin-table erp-table ${head.length > 2 ? "erp-table-cards" : ""}`}>
            <thead>
              <tr>
                {columns.map((column, index) => (
                  <th key={index} className={kind(index)}>
                    {column.label || <span className="sr-only">Actions</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  {row.cells.map((cell, index) => (
                    <td key={index} className={kind(index)} data-label={columns[index]?.label}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function Loading() {
  return (
    <div className="erp-loading" role="status">
      <span className="sr-only">Loading</span>
      {[0, 1, 2, 3].map((row) => (
        <div key={row} />
      ))}
    </div>
  );
}

export function Act({
  children,
  onClick,
  disabled,
  main,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  main?: boolean;
}) {
  return (
    <button
      type="button"
      className={`admin-btn admin-btn-sm ${main ? "admin-btn-primary" : "admin-btn-secondary"}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function IconAct({
  icon,
  label,
  onClick,
}: {
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="admin-btn admin-btn-ghost erp-icon-btn"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}

/** Shared drag-and-drop payload helpers for the ERP boards (kanban, reconciliation). */
const DND_MIME = "application/fixxer-erp";
export function setDragData(e: DragEvent, data: unknown) {
  e.dataTransfer.setData(DND_MIME, JSON.stringify(data));
  e.dataTransfer.effectAllowed = "move";
}
export function readDragData<T>(e: DragEvent): T | null {
  const raw = e.dataTransfer.getData(DND_MIME);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export type Technician = {
  _id: string;
  name: string;
  phone?: string;
  employmentType?: "PARTNER" | "FIXXER_STAFF";
  isActive?: boolean;
};
export const useTechnicians = () => useLoad<Technician[]>("admin/staff/technicians").data ?? [];
export const technicianOptions = (list: Technician[]) =>
  list.map((t) => ({ value: t._id, label: t.phone ? `${t.name} (${t.phone})` : t.name }));
