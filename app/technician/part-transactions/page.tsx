"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { technicianApi } from "@/app/lib/technician-api";
import type { PaginatedResponse, PartInventoryTransaction } from "@/app/types/technician";
import { useTechnicianAuth } from "@/app/context/TechnicianAuthContext";

export default function TechnicianTransactionsPage(){
  const {request}=useTechnicianAuth();const[page,setPage]=useState(1);const[data,setData]=useState<PaginatedResponse<PartInventoryTransaction>|null>(null);const[loading,setLoading]=useState(true);const[error,setError]=useState("");
  const load=useCallback(async()=>{setLoading(true);setError("");try{setData(await technicianApi(request).transactions(page,20));}catch(e){setError(e instanceof Error?e.message:"Could not load part transactions.");}finally{setLoading(false);}},[page,request]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch the page selected by the pagination controls.
  useEffect(()=>{void load();},[load]);
  return <div className="tech-stack"><div className="tech-page-head"><div><h1>Part transactions</h1><p>Inventory issue and return movements recorded for your jobs.</p></div><button className="tech-button secondary" onClick={()=>void load()}>Refresh</button></div>
    {error&&<div className="tech-error" role="alert">{error} <button className="tech-button secondary" onClick={()=>void load()}>Retry</button></div>}
    <section className="tech-card"><div className="tech-table-wrap">{loading?<div className="tech-state">Loading transaction history…</div>:data?.data.length?<table className="tech-table"><thead><tr><th>Movement</th><th>Part</th><th>Quantity</th><th>Job</th><th>Visit</th><th>Date</th></tr></thead><tbody>{data.data.map(row=><tr key={row.transactionId}><td><span className={`tech-badge ${row.type==="ISSUE"?"amber":"green"}`}>{row.type}</span></td><td><strong>{row.sparePart?.name||row.sparePart?.sku||"Part unavailable"}</strong><div className="tech-muted">{row.sparePart?.partNumber||row.sparePart?.partCategory||""}</div></td><td>{row.quantity}{row.relatedIssue?` · issue of ${row.relatedIssue.quantity}`:""}</td><td>{row.booking?<Link className="tech-job-link" href={`/technician/jobs/${encodeURIComponent(row.booking.id)}`}>{row.booking.serviceId&&typeof row.booking.serviceId==="object"?row.booking.serviceId.name||"Open job":"Open job"}</Link>:"—"}</td><td>{row.visit?.visitOrder?`Visit ${row.visit.visitOrder}`:"—"}</td><td>{row.timestamp?new Date(row.timestamp).toLocaleString():"—"}</td></tr>)}</tbody></table>:<div className="tech-empty">No part transactions have been recorded.</div>}</div>
      {data&&<div className="tech-row" style={{marginTop:14}}><span className="tech-muted">{data.total} transaction(s) · Page {data.page} of {Math.max(data.totalPages,1)}</span><div className="tech-inline"><button className="tech-button secondary" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="tech-button secondary" disabled={page>=data.totalPages||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>}
    </section>
  </div>;
}
