"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { STAFF_ROLES } from "@/app/lib/erp";
import { Act, DataTable, Notice, PageHead, useActions, useLoad } from "../components/erp-ui";

type Branch = { _id: string; name: string; code: string; city?: string };
type Account = {
  _id: string;
  fullName?: string;
  phone?: string;
  role: "ADMIN" | "STAFF";
  staffRoles?: string[];
  branchIds?: string[];
};

export default function StaffPage() {
  const load = useLoad<Account[]>("admin/staff");
  const branches = useLoad<Branch[]>("admin/staff/branches");
  const { ask, run, send, busy, ui } = useActions(() =>
    Promise.all([load.reload(), branches.reload()]),
  );
  const [editing, setEditing] = useState<Account | "new" | null>(null);
  const branchName = (id: string) =>
    branches.data?.find((b) => b._id === id)?.name ?? "Unknown branch";
  return (
    <div className="erp-stack">
      <PageHead
        title="Staff access"
        note="Give office staff their own login. Each sees only the work of their role and branch."
      >
        <Act
          onClick={() =>
            ask({
              title: "Add a branch",
              fields: [
                { name: "name", label: "Name" },
                { name: "code", label: "Short code", hint: "2 to 6 letters, for example PAT." },
                { name: "city", label: "City", optional: true },
              ],
              confirm: "Add branch",
              submit: (v) =>
                send("POST", "admin/staff/branches", {
                  name: v.name,
                  code: v.code.toUpperCase(),
                  city: v.city || undefined,
                }),
            })
          }
        >
          Add branch
        </Act>
        <Act main disabled={!branches.data?.length} onClick={() => setEditing("new")}>
          Add staff
        </Act>
      </PageHead>
      {ui}
      {branches.data?.length === 0 && (
        <Notice bad>Add your first branch before adding staff.</Notice>
      )}
      {editing && branches.data && (
        <AccessForm
          key={editing === "new" ? "new" : editing._id}
          account={editing === "new" ? null : editing}
          branches={branches.data}
          busy={busy}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            const saved = await run(
              () =>
                editing === "new"
                  ? send("POST", "admin/staff", body)
                  : send("PUT", `admin/staff/${editing._id}/access`, body),
              "Access saved.",
            );
            if (saved) setEditing(null);
          }}
        />
      )}
      <DataTable
        load={load}
        empty="No accounts."
        head={["Name", "Phone", "Can do", "Branches", ""]}
        rows={load.data?.map((account) => ({
          key: account._id,
          cells: [
            <strong key="n">{account.fullName || "No name"}</strong>,
            account.phone || "—",
            account.role === "ADMIN"
              ? "Everything (admin)"
              : account.staffRoles
                  ?.map((role) => STAFF_ROLES.find((r) => r.value === role)?.label ?? role)
                  .join(", "),
            account.role === "ADMIN" ? "All" : account.branchIds?.map(branchName).join(", "),
            <div className="erp-row" key="a">
              {account.role === "STAFF" && (
                <Act onClick={() => setEditing(account)}>Change access</Act>
              )}
              <Act
                onClick={() =>
                  ask({
                    title: `New password for ${account.fullName || account.phone}`,
                    note: "This signs them out everywhere. Tell them the password in person or by phone.",
                    fields: [
                      {
                        name: "password",
                        label: "New password",
                        type: "password",
                        hint: "At least 10 characters.",
                      },
                    ],
                    confirm: "Set password",
                    done: "Password changed.",
                    submit: (v) => send("PUT", `admin/staff/${account._id}/password`, v),
                  })
                }
              >
                Set password
              </Act>
            </div>,
          ],
        }))}
      />
    </div>
  );
}

function AccessForm({
  account,
  branches,
  busy,
  onSave,
  onClose,
}: {
  account: Account | null;
  branches: Branch[];
  busy: boolean;
  onSave: (body: unknown) => Promise<void>;
  onClose: () => void;
}) {
  const [roles, setRoles] = useState(account?.staffRoles ?? []);
  const [ids, setIds] = useState(
    account?.branchIds ?? (branches.length === 1 ? [branches[0]._id] : []),
  );
  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const access = { staffRoles: roles, branchIds: roles.length ? ids : [] };
    void onSave(
      account
        ? access
        : {
            ...access,
            fullName: form.get("fullName"),
            phone: form.get("phone"),
            password: form.get("password"),
          },
    );
  };
  return (
    <form className="admin-card erp-stack" style={{ padding: 20 }} onSubmit={submit}>
      <h3 style={{ fontWeight: 800 }}>
        {account ? `Access for ${account.fullName || account.phone}` : "Add staff"}
      </h3>
      {!account && (
        <div className="erp-row">
          <label>
            <span className="admin-label">Full name</span>
            <input className="admin-input" name="fullName" required maxLength={100} />
          </label>
          <label>
            <span className="admin-label">Phone</span>
            <input
              className="admin-input"
              name="phone"
              type="tel"
              required
              pattern="\d{10}"
              title="10 digits"
            />
          </label>
          <label>
            <span className="admin-label">Password (10 or more characters)</span>
            <input
              className="admin-input"
              name="password"
              type="password"
              required
              minLength={10}
              maxLength={72}
              autoComplete="new-password"
            />
          </label>
        </div>
      )}
      <fieldset>
        <legend className="admin-label">What they do</legend>
        {STAFF_ROLES.map((role) => (
          <label key={role.value} className="erp-row" style={{ padding: "4px 0" }}>
            <input
              type="checkbox"
              checked={roles.includes(role.value)}
              onChange={() => setRoles((now) => toggle(now, role.value))}
            />
            <strong>{role.label}</strong>
            <span className="erp-dim">{role.does}</span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend className="admin-label">Branches</legend>
        {branches.map((branch) => (
          <label key={branch._id} className="erp-row" style={{ padding: "4px 0" }}>
            <input
              type="checkbox"
              checked={ids.includes(branch._id)}
              onChange={() => setIds((now) => toggle(now, branch._id))}
            />
            {branch.name} ({branch.code})
          </label>
        ))}
      </fieldset>
      {account && roles.length === 0 && (
        <Notice bad>
          With nothing ticked, this person loses access to the admin console at once.
        </Notice>
      )}
      <div className="erp-row">
        <button className="admin-btn admin-btn-primary admin-btn-sm" disabled={busy}>
          {account && roles.length === 0 ? "Remove access" : "Save"}
        </button>
        <Act onClick={onClose}>Cancel</Act>
      </div>
    </form>
  );
}
