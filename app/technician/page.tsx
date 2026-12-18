"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { technicianApi } from "@/app/lib/technician-api";
import type { TechnicianJob } from "@/app/types/technician";
import { useTechnicianAuth } from "@/app/context/TechnicianAuthContext";
import TechnicianJobCard from "./TechnicianJobCard";

export default function TechnicianDashboard() {
  const { request, user } = useTechnicianAuth();
  const [jobs, setJobs] = useState<TechnicianJob[]>([]);
  const [available, setAvailable] = useState<TechnicianJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const api = technicianApi(request); const [assigned, open] = await Promise.all([api.jobs(), api.availableJobs()]); setJobs(assigned); setAvailable(open); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load your dashboard."); }
    finally { setLoading(false); }
  }, [request]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Load dashboard data when its authenticated request callback becomes available.
  useEffect(() => { void load(); }, [load]);
  const active = jobs.filter(j => !["COMPLETED", "PAYMENT_COLLECTED", "CANCELLED"].includes(j.status));
  const completed = jobs.filter(j => ["COMPLETED", "PAYMENT_COLLECTED"].includes(j.status));

  return <div className="tech-stack">
    <div className="tech-page-head"><div><h1>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {user?.technician.name || user?.fullName || "Technician"}</h1><p>Your work schedule and eligible service requests.</p></div><button className="tech-button secondary" onClick={()=>void load()}>Refresh</button></div>
    {!user?.technician.isActive && <div className="tech-notice">Your technician profile is not active yet. Contact Fixxer support to complete onboarding before using job actions.</div>}
    {error && <div className="tech-error" role="alert">{error} <button className="tech-button secondary" onClick={()=>void load()}>Retry</button></div>}
    <div className="tech-grid"><div className="tech-stat"><span>Active jobs</span><strong>{loading ? "—" : active.length}</strong></div><div className="tech-stat"><span>Completed jobs</span><strong>{loading ? "—" : completed.length}</strong></div><div className="tech-stat"><span>Available jobs</span><strong>{loading ? "—" : available.length}</strong></div></div>
    <section className="tech-card"><div className="tech-row"><h2 className="tech-section-title">Your active jobs</h2><Link className="tech-job-link" href="/technician/jobs">All jobs →</Link></div>
      {loading ? <div className="tech-state">Loading your jobs…</div> : active.length ? <div className="tech-list">{active.slice(0, 5).map(j=><TechnicianJobCard key={j._id || j.jobId} job={j}/>)}</div> : <div className="tech-empty">No active jobs assigned to you.</div>}
    </section>
    <section className="tech-card"><div className="tech-row"><h2 className="tech-section-title">Open service requests</h2><Link className="tech-job-link" href="/technician/jobs?view=available">Browse all →</Link></div>
      {loading ? <div className="tech-state">Finding eligible jobs…</div> : available.length ? <div className="tech-list">{available.slice(0, 3).map(j=><TechnicianJobCard key={j._id || j.jobId} job={j}/>)}</div> : <div className="tech-empty">No open jobs currently match your service area and skills.</div>}
    </section>
  </div>;
}
