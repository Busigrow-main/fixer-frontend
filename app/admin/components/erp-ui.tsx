"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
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
      {message && !form && <Notice bad={message.bad}>{message.text}</Notice>}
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

export function Notice({ bad, children }: { bad?: boolean; children: ReactNode }) {
  return (
    <div
      role={bad ? "alert" : "status"}
      className="admin-card erp-notice"
      style={{ color: bad ? "var(--admin-error)" : "var(--admin-success)" }}
    >
      {children}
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
          {error && (
            <p role="alert" style={{ color: "var(--admin-error)", fontSize: 13 }}>
              {error}
            </p>
          )}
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
    <div className="erp-row erp-between">
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>{title}</h2>
        <p className="erp-dim">{note}</p>
      </div>
      <div className="erp-row">{children}</div>
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="erp-row">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          aria-pressed={tab.value === value}
          className={`admin-btn admin-btn-sm ${tab.value === value ? "admin-btn-primary" : "admin-btn-secondary"}`}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function Cards({
  items,
}: {
  items: { label: string; value: ReactNode; note?: ReactNode }[];
}) {
  return (
    <div className="admin-stats-grid">
      {items.map((item) => (
        <div className="admin-card admin-metric-card" key={item.label}>
          <div className="admin-metric-label">{item.label}</div>
          <div className="admin-metric-value" style={{ fontSize: 24 }}>
            {item.value}
          </div>
          {item.note && <small className="erp-dim">{item.note}</small>}
        </div>
      ))}
    </div>
  );
}

/** A table that says when it is loading, failed or empty. */
export function DataTable({
  title,
  head,
  rows,
  empty,
  load,
}: {
  title?: string;
  head: string[];
  rows?: { key: string; cells: ReactNode[] }[];
  empty: string;
  load?: { loading: boolean; error?: string };
}) {
  return (
    <section className="erp-stack" style={{ gap: 8 }}>
      {title && <h3 style={{ fontSize: 15, fontWeight: 800 }}>{title}</h3>}
      {load?.error ? (
        <Notice bad>{load.error}</Notice>
      ) : load?.loading || !rows ? (
        <div className="admin-card erp-empty">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="admin-card erp-empty">{empty}</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table erp-table">
            <thead>
              <tr>
                {head.map((label, index) => (
                  <th key={index}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  {row.cells.map((cell, index) => (
                    <td key={index}>{cell}</td>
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
