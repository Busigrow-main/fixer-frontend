"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { apiFetch } from "@/app/lib/api-client";
import { Notice, PageHead } from "../components/erp-ui";

export default function AccountPage() {
  const { token, replaceToken } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get("newPassword") !== data.get("again")) {
      setMessage({ text: "The two new passwords are different.", bad: true });
      return;
    }
    setBusy(true);
    try {
      const { access_token } = await apiFetch<{ access_token: string }>(
        "/api/v1/auth/change-password",
        {
          method: "POST",
          token,
          body: {
            currentPassword: data.get("currentPassword"),
            newPassword: data.get("newPassword"),
          },
        },
      );
      // The old session ended with the old password.
      await replaceToken(access_token);
      form.reset();
      setMessage({ text: "Password changed. Other devices are signed out." });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Could not change the password.",
        bad: true,
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="erp-stack" style={{ maxWidth: 460 }}>
      <PageHead
        title="Change password"
        note="Use at least 10 characters that you do not use anywhere else."
      />
      {message && <Notice bad={message.bad}>{message.text}</Notice>}
      <form className="admin-card erp-stack" style={{ padding: 20 }} onSubmit={submit}>
        <label>
          <span className="admin-label">Current password</span>
          <input
            className="admin-input"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
          />
        </label>
        <label>
          <span className="admin-label">New password</span>
          <input
            className="admin-input"
            name="newPassword"
            type="password"
            required
            minLength={10}
            maxLength={72}
            autoComplete="new-password"
          />
        </label>
        <label>
          <span className="admin-label">New password again</span>
          <input
            className="admin-input"
            name="again"
            type="password"
            required
            autoComplete="new-password"
          />
        </label>
        <button className="admin-btn admin-btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </button>
      </form>
    </div>
  );
}
