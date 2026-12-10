"use client";

import { useCallback, useEffect, useState } from "react";
import { technicianApi } from "@/app/lib/technician-api";
import type { TechnicianJob } from "@/app/types/technician";
import { useTechnicianAuth } from "@/app/context/TechnicianAuthContext";
import TechnicianJobCard from "../TechnicianJobCard";

const filters = ["ALL", "ASSIGNED", "TODAY", "COMPLETED", "CANCELLED", "AVAILABLE"] as const;
export default function TechnicianJobsPage() {
  const { request } = useTechnicianAuth();
  const [filter, setFilter] = useState<string>("ALL");
  const [jobs, setJobs] = useState<TechnicianJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { const api=technicianApi(request); setJobs(filter === "AVAILABLE" ? await api.availableJobs() : await api.jobs(filter === "ALL" ? undefined : filter)); } catch(e) { setError(e instanceof Error ? e.message : "Could not load jobs."); } finally { setLoading(false); } }, [filter,request]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch list data when the selected backend filter changes.
  useEffect(()=>{void load();},[load]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Initialize the filter from the optional browser query.
  useEffect(()=>{if(new URLSearchParams(window.location.search).get("view")==="available")setFilter("AVAILABLE");},[]);
  return <div className="tech-stack"><div className="tech-page-head"><div><h1>Jobs</h1><p>Manage assignments and browse eligible open work.</p></div><button className="tech-button secondary" onClick={()=>void load()}>Refresh</button></div>
    <div className="tech-inline">{filters.map(f=><button key={f} className={`tech-button ${filter===f?"":"secondary"}`} onClick={()=>setFilter(f)}>{f === "AVAILABLE" ? "Open jobs" : f[0]+f.slice(1).toLowerCase()}</button>)}</div>
    {error&&<div className="tech-error" role="alert">{error} <button className="tech-button secondary" onClick={()=>void load()}>Retry</button></div>}
    <section className="tech-card">{loading?<div className="tech-state">Loading jobs…</div>:jobs.length?<div className="tech-list">{jobs.map(job=><TechnicianJobCard key={job._id||job.jobId} job={job} />)}</div>:<div className="tech-empty">{filter==="AVAILABLE"?"No eligible open jobs right now.":"No jobs found for this filter."}</div>}</section>
  </div>;
}
