"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTechnicianAuth } from "@/app/context/TechnicianAuthContext";

export default function TechnicianLoginPage() {
  const { sendOtp, verifyOtp } = useTechnicianAuth();
  const [expired, setExpired] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [devOtp, setDevOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // eslint-disable-next-line react-hooks/set-state-in-effect -- The redirect query is only available in the browser.
  useEffect(() => { setExpired(new URLSearchParams(window.location.search).has("expired")); }, []);

  async function requestOtp(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { const result = await sendOtp(phone.trim()); setSent(true); setDevOtp(result.devOtp || ""); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not send login code."); }
    finally { setBusy(false); }
  }
  async function signIn(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await verifyOtp(phone.trim(), otp.trim()); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not verify login code."); }
    finally { setBusy(false); }
  }

  return <div className="tech-auth-wrap"><section className="tech-auth-card">
    <Link className="tech-brand" href="/"><span className="tech-brand-mark">F</span><span>Fixxer <small>Technician Portal</small></span></Link>
    <h1>Sign in to your work desk</h1><p>Use your registered technician phone number to access assigned jobs and service tools.</p>
    {expired && <div className="tech-notice">Your session expired. Sign in again to continue.</div>}
    {error && <div className="tech-error" role="alert">{error}</div>}
    {!sent ? <form className="tech-stack" onSubmit={requestOtp}>
      <label className="tech-field">Phone number<input autoComplete="tel" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} required minLength={8} maxLength={15} placeholder="Registered phone number" /></label>
      <button className="tech-button" disabled={busy}>{busy ? "Sending code…" : "Send sign-in code"}</button>
    </form> : <form className="tech-stack" onSubmit={signIn}>
      <div className="tech-notice">A verification code was sent to {phone}.</div>
      {devOtp && <div className="tech-success">Development OTP: <strong>{devOtp}</strong></div>}
      <label className="tech-field">Verification code<input autoComplete="one-time-code" inputMode="numeric" value={otp} onChange={e=>setOtp(e.target.value)} required minLength={4} maxLength={8} /></label>
      <button className="tech-button" disabled={busy}>{busy ? "Verifying…" : "Verify and continue"}</button>
      <button type="button" className="tech-button secondary" disabled={busy} onClick={()=>{setSent(false);setOtp("");setError("");}}>Use another phone</button>
    </form>}
  </section></div>;
}
