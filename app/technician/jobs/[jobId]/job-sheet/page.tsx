"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ApiError } from "@/app/lib/api-client";
import { technicianApi } from "@/app/lib/technician-api";
import type { TechnicianJobSheet } from "@/app/types/technician";
import { useTechnicianAuth } from "@/app/context/TechnicianAuthContext";

const fields = ["diagnosis","workDone","recommendations","warrantyPeriod","asset","warrantyCode","warrantyDesc","assetSaleDate","assetExpiryDate","contractCode","contractDesc","contractStartDate","contractExpiryDate","visitCategory","invoiceNumber"] as const;
const labels: Record<string,string> = { diagnosis:"Diagnosis",workDone:"Work done",recommendations:"Recommendations",warrantyPeriod:"Warranty period",asset:"Asset",warrantyCode:"Warranty code",warrantyDesc:"Warranty description",assetSaleDate:"Asset sale date",assetExpiryDate:"Asset expiry date",contractCode:"Contract code",contractDesc:"Contract description",contractStartDate:"Contract start date",contractExpiryDate:"Contract expiry date",visitCategory:"Visit category",invoiceNumber:"Invoice number" };

export default function TechnicianJobSheetPage() {
  const { jobId } = useParams<{jobId:string}>();
  const { request } = useTechnicianAuth();
  const [sheet,setSheet]=useState<TechnicianJobSheet|null>(null);
  const [product,setProduct]=useState({brand:"",modelNumber:"",serialNumber:""});
  const [jobDetails,setJobDetails]=useState<Record<string,string>>({});
  const [serviceTotal,setServiceTotal]=useState("");
  const [remarks,setRemarks]=useState("");
  const [images,setImages]=useState("");
  const [visit,setVisit]=useState({jobDescription:"Service Visit",scheduledDate:new Date().toISOString().slice(0,10),timeIn:"",timeOut:""});
  const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [message,setMessage]=useState("");
  const load=useCallback(async()=>{setLoading(true);setError("");try{const value=await technicianApi(request).jobSheet(jobId);setSheet(value);setProduct({brand:value.productDetails?.brand||"",modelNumber:value.productDetails?.modelNumber||"",serialNumber:value.productDetails?.serialNumber||""});setJobDetails(Object.fromEntries(fields.map(k=>[k,value.jobDetails?.[k]||""])));setServiceTotal(value.invoiceData?.serviceTotal==null?"":String(value.invoiceData.serviceTotal));setRemarks(value.completionData?.remarks||"");setImages((value.completionData?.images||[]).join("\n"));}catch(e){setError(e instanceof Error?e.message:"Could not load the job sheet.");}finally{setLoading(false);}},[jobId,request]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch and initialize the editable form from the route's job sheet.
  useEffect(()=>{void load();},[load]);
  const save=async(e:React.FormEvent)=>{e.preventDefault();if(!sheet?.editable)return;setBusy(true);setError("");setMessage("");try{const next=await technicianApi(request).saveJobSheet(jobId,{productDetails:product,jobDetails,invoice:{serviceTotal:serviceTotal===""?undefined:Number(serviceTotal)},expectedRevision:sheet.jobSheetRevision,remarks,images:images.split("\n").map(x=>x.trim()).filter(Boolean)});setSheet(next);setMessage("Job sheet saved.");}catch(error){if(error instanceof ApiError&&error.status===409){setError("This job sheet changed elsewhere. Load the latest version before saving again.");}else setError(error instanceof Error?error.message:"Could not save the job sheet.");}finally{setBusy(false);}};
  const saveVisit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError("");setMessage("");try{await technicianApi(request).visit(jobId,{jobDescription:visit.jobDescription,scheduledDate:visit.scheduledDate,timeIn:visit.timeIn||undefined,timeOut:visit.timeOut||undefined});setMessage("Visit recorded.");setVisit(v=>({...v,timeIn:"",timeOut:""}));await load();}catch(e){setError(e instanceof Error?e.message:"Could not save the visit.");}finally{setBusy(false);}};
  if(loading)return <div className="tech-state">Loading job sheet…</div>;
  return <div className="tech-stack"><div className="tech-page-head"><div><Link className="tech-job-link" href={`/technician/jobs/${encodeURIComponent(jobId)}`}>← Job details</Link><h1 style={{marginTop:8}}>Job sheet</h1><p>Record appliance details, diagnosis, service notes, charges and visits.</p></div><span className={`tech-badge ${sheet?.editable?"green":"amber"}`}>{sheet?.editable?"EDITABLE":"READ ONLY"}</span></div>
    {error&&<div className="tech-error" role="alert">{error} <button className="tech-button secondary" onClick={()=>void load()}>Reload latest</button></div>}{message&&<div className="tech-success" role="status">{message}</div>}
    {!sheet&&<section className="tech-card"><div className="tech-empty">{error||"Job sheet is unavailable."}</div><button className="tech-button secondary" onClick={()=>void load()}>Retry</button></section>}
    {sheet&&<>
      {!sheet.editable&&<div className="tech-notice">This sheet is read-only. The backend permits updates only for accepted jobs in EN_ROUTE or IN_PROGRESS and before billing or closure.</div>}
      <form className="tech-card tech-stack" onSubmit={save}><h2 className="tech-section-title">Appliance and service information</h2>
        <div className="tech-form-grid">{([["brand","Brand"],["modelNumber","Model number"],["serialNumber","Serial number"]] as const).map(([key,label])=><label key={key} className="tech-field">{label}<input disabled={!sheet.editable||busy} value={product[key]} onChange={e=>setProduct(p=>({...p,[key]:e.target.value}))}/></label>)}</div>
        {fields.map(key=><label className="tech-field" key={key}>{labels[key]}<textarea disabled={!sheet.editable||busy} value={jobDetails[key]||""} onChange={e=>setJobDetails(v=>({...v,[key]:e.target.value}))}/></label>)}
        <div className="tech-form-grid"><label className="tech-field">Service total (₹)<input type="number" min="0" step="0.01" disabled={!sheet.editable||busy} value={serviceTotal} onChange={e=>setServiceTotal(e.target.value)}/></label><label className="tech-field">Completion remarks<textarea disabled={!sheet.editable||busy} value={remarks} onChange={e=>setRemarks(e.target.value)}/></label></div>
        <label className="tech-field">Image URLs (one URL per line)<textarea disabled={!sheet.editable||busy} value={images} onChange={e=>setImages(e.target.value)}/></label>
        <div className="tech-inline"><span className="tech-muted">Revision {sheet.jobSheetRevision} · Last updated {sheet.jobSheetUpdatedAt?new Date(sheet.jobSheetUpdatedAt).toLocaleString():"not yet"}</span><button className="tech-button" disabled={!sheet.editable||busy}>{busy?"Saving…":"Save job sheet"}</button></div>
      </form>
      <section className="tech-card tech-stack"><h2 className="tech-section-title">Visits</h2>
        {sheet.visits.length===0&&<p className="tech-muted">No visits recorded yet.</p>}
        {sheet.visits.map(v=><article key={v._id} className="tech-list-item"><div><div className="tech-inline"><strong>Visit {v.visitOrder||""}</strong><span className="tech-badge">{v.status||"IN_PROGRESS"}</span></div><div className="tech-muted">{v.jobDescription||"Service Visit"} · {v.scheduledDate?new Date(v.scheduledDate).toLocaleDateString():"Date not set"}{v.timeIn?` · In ${new Date(v.timeIn).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`:""}{v.timeOut?` · Out ${new Date(v.timeOut).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`:""}</div></div></article>)}
        {sheet.editable&&<form className="tech-card" style={{padding:14}} onSubmit={e=>void saveVisit(e)}><h3 className="tech-section-title">Record another visit</h3><div className="tech-form-grid"><label className="tech-field">Description<input value={visit.jobDescription} onChange={e=>setVisit({...visit,jobDescription:e.target.value})}/></label><label className="tech-field">Scheduled date<input type="date" value={visit.scheduledDate} onChange={e=>setVisit({...visit,scheduledDate:e.target.value})}/></label><label className="tech-field">Time in<input type="time" value={visit.timeIn} onChange={e=>setVisit({...visit,timeIn:e.target.value})}/></label><label className="tech-field">Time out<input type="time" value={visit.timeOut} onChange={e=>setVisit({...visit,timeOut:e.target.value})}/></label></div><button className="tech-button" disabled={busy}>Add visit</button></form>}
      </section>
      <section className="tech-card"><h2 className="tech-section-title">Billing and parts overview</h2><dl className="tech-details"><div><dt>Service total</dt><dd>₹{Number(sheet.invoiceData?.serviceTotal||0).toLocaleString("en-IN")}</dd></div><div><dt>Parts total</dt><dd>₹{Number(sheet.invoiceData?.partsTotal||0).toLocaleString("en-IN")}</dd></div><div><dt>Self-sourced part fees</dt><dd>{sheet.selfPartFeePreview.selfPartCount} line(s) · ₹{sheet.selfPartFeePreview.totalFee}</dd></div><div><dt>Technician settlement</dt><dd>{JSON.stringify(sheet.technicianSettlement)}</dd></div></dl><div className="tech-actions" style={{marginTop:14}}><Link className="tech-button secondary" href={`/technician/parts?job=${encodeURIComponent(jobId)}`}>Manage parts and returns</Link></div></section>
    </>}
  </div>;
}
