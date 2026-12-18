"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { technicianApi } from "@/app/lib/technician-api";
import type { TechnicianJob } from "@/app/types/technician";
import { useTechnicianAuth } from "@/app/context/TechnicianAuthContext";
import { jobAddress, jobService } from "../../TechnicianJobCard";

export default function TechnicianJobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const { request } = useTechnicianAuth();
  const [job, setJob] = useState<TechnicianJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [reason, setReason] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [fixxerCode, setFixxerCode] = useState("");
  const [signatureUrl, setSignatureUrl] = useState("");
  const [remarks, setRemarks] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH"|"UPI"|"CARD">("CASH");

  const load = useCallback(async () => { setLoading(true); setError(""); try { setJob(await technicianApi(request).job(jobId)); } catch(e) { setError(e instanceof Error ? e.message : "Could not load this job."); } finally { setLoading(false); } }, [jobId,request]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch the selected job when the route id changes.
  useEffect(()=>{void load();},[load]);
  const run = async (action: () => Promise<unknown>, success: string) => { setBusy(true); setError(""); setInfo(""); try { await action(); setInfo(success); await load(); } catch(e) { setError(e instanceof Error ? e.message : "The job action failed."); } finally { setBusy(false); } };

  if(loading) return <div className="tech-state">Loading job details…</div>;
  if(!job) return <div className="tech-stack"><div className="tech-page-head"><div><h1>Job details</h1><p>Job information is unavailable.</p></div></div>{error&&<div className="tech-error">{error}</div>}<button className="tech-button secondary" onClick={()=>void load()}>Retry</button></div>;
  const customer = typeof job.customer === "object" && job.customer ? job.customer : typeof job.userId === "object" ? job.userId : null;
  const accepted = job.assignmentStatus === "ACCEPTED";
  const customerVerified = Boolean(job.completionOtpVerified || job.customerSignatureUrl);
  const openUnclaimed = job.dispatchStatus === "OPEN" && !job.technicianId;
  const date = job.preferredVisitDate || job.createdAt;

  return <div className="tech-stack">
    <div className="tech-page-head"><div><Link className="tech-job-link" href="/technician/jobs">← Jobs</Link><h1 style={{marginTop:8}}>{jobService(job)}</h1><p>Job reference {job._id || jobId}</p></div><span className={`tech-badge ${job.status==="COMPLETED"||job.status==="PAYMENT_COLLECTED"?"green":"amber"}`}>{job.status.replaceAll("_"," ")}</span></div>
    {error&&<div className="tech-error" role="alert">{error}</div>}{info&&<div className="tech-success" role="status">{info}</div>}
    {!job.technicianId && <div className="tech-notice">This eligible open job is visible before claiming. Customer contact details are shown only when provided by the backend.</div>}
    <section className="tech-card"><h2 className="tech-section-title">Service and customer</h2><dl className="tech-details">
      <div><dt>Customer</dt><dd>{customer?.fullName || "Customer"}</dd></div><div><dt>Phone</dt><dd>{customer?.phone || "Not provided"}</dd></div>
      <div><dt>Service date</dt><dd>{date ? new Date(date).toLocaleString() : "Not scheduled"}</dd></div><div><dt>Estimated amount</dt><dd>{job.estimatedAmount == null ? "—" : `₹${Number(job.estimatedAmount).toLocaleString("en-IN")}`}</dd></div>
      <div><dt>Service address</dt><dd>{jobAddress(job)}</dd></div><div><dt>Problem description</dt><dd>{job.problem || job.description || "No description provided"}</dd></div>
      <div><dt>Assignment</dt><dd>{job.assignmentStatus?.replaceAll("_"," ") || "Open"}</dd></div><div><dt>Payment</dt><dd>{job.paymentStatus || "Not recorded"}{job.jobPaymentMethod ? ` · ${job.jobPaymentMethod}` : ""}</dd></div>
    </dl></section>
    <section className="tech-card tech-stack"><h2 className="tech-section-title">Job actions</h2>
      {openUnclaimed&&<button className="tech-button" disabled={busy} onClick={()=>window.confirm("Claim this job? It will be assigned to your technician account.")&&void run(()=>technicianApi(request).claim(jobId),"Job claimed successfully.")}>Claim this job</button>}
      {job.assignmentStatus==="PENDING_ACCEPTANCE"&&<div className="tech-stack"><p className="tech-muted">An assignment is waiting for your response.</p><div className="tech-actions"><button className="tech-button" disabled={busy} onClick={()=>void run(()=>technicianApi(request).accept(jobId),"Assignment accepted.")}>Accept assignment</button></div><label className="tech-field">Reason for declining<input value={reason} maxLength={500} onChange={e=>setReason(e.target.value)} placeholder="Required to reject the assignment" /></label><button className="tech-button danger" disabled={busy||!reason.trim()} onClick={()=>window.confirm("Reject and release this assignment?")&&void run(()=>technicianApi(request).reject(jobId,reason.trim()),"Assignment rejected.")}>Reject assignment</button></div>}
      {accepted&&job.status==="ASSIGNED"&&<button className="tech-button" disabled={busy} onClick={()=>{
        if(!navigator.geolocation){setError("Location is not available in this browser.");return;}
        setBusy(true);navigator.geolocation.getCurrentPosition(pos=>void run(()=>technicianApi(request).arrival(jobId,pos.coords.latitude,pos.coords.longitude),"Arrival recorded."),err=>{setBusy(false);setError(err.message||"Could not get your location. Allow location access and retry.");},{enableHighAccuracy:true,timeout:15000});
      }}>Record arrival with GPS</button>}
      {accepted&&job.status==="EN_ROUTE"&&<button className="tech-button" disabled={busy} onClick={()=>void run(()=>technicianApi(request).updateStatus(jobId,"IN_PROGRESS"),"Job marked in progress.")}>Start service</button>}
      {accepted&&job.status==="IN_PROGRESS"&&<div className="tech-stack">
        <label className="tech-field">Customer completion notes<textarea value={remarks} onChange={e=>setRemarks(e.target.value)} placeholder="Work completed and observations" /></label>
        <button className="tech-button secondary" disabled={busy} onClick={()=>void run(()=>technicianApi(request).completion(jobId,{remarks,images:[]}),"Completion notes saved and invoice refreshed.")}>Save completion notes</button>
        {job.otpRequired&&!job.completionOtpVerified&&<div className="tech-stack"><p className="tech-muted">This job requires customer OTP verification before completion.</p><button className="tech-button secondary" disabled={busy} onClick={()=>void run(async()=>{const r=await technicianApi(request).generateOtp(jobId);setDevOtp(r.devOtp||"");},"Customer OTP sent.")}>Send customer OTP</button>{devOtp&&<div className="tech-success">Development OTP: <strong>{devOtp}</strong></div>}<div className="tech-inline"><label className="tech-field" style={{flex:1}}>Customer OTP<input inputMode="numeric" value={otp} onChange={e=>setOtp(e.target.value)} /></label><button className="tech-button" disabled={busy||!otp.trim()} onClick={()=>void run(()=>technicianApi(request).verifyOtp(jobId,otp.trim()),"Customer OTP verified.")}>Verify OTP</button></div></div>}
        {!job.otpRequired&&!job.customerSignatureUrl&&<div className="tech-inline"><label className="tech-field" style={{flex:1}}>Customer signature URL<input value={signatureUrl} onChange={e=>setSignatureUrl(e.target.value)} placeholder="Signature image URL" /></label><button className="tech-button secondary" disabled={busy||!signatureUrl.trim()} onClick={()=>void run(()=>technicianApi(request).signature(jobId,signatureUrl.trim()),"Customer signature recorded.")}>Save signature</button></div>}
        {customerVerified&&<div className="tech-success">Customer completion verification recorded.</div>}
        <label className="tech-field">FIXXER completion code<input value={fixxerCode} onChange={e=>setFixxerCode(e.target.value)} autoComplete="one-time-code" /></label>
        <button className="tech-button" disabled={busy||!fixxerCode.trim()||(job.otpRequired&&!job.completionOtpVerified)||(!job.otpRequired&&!job.customerSignatureUrl)} onClick={()=>window.confirm("Mark this service job completed?")&&void run(()=>technicianApi(request).updateStatus(jobId,"COMPLETED",fixxerCode.trim()),"Job marked completed.")}>Complete job</button>
      </div>}
      {job.status==="COMPLETED"&&!job.isBilled&&<div className="tech-stack"><p className="tech-muted">Record the payment collected from the customer. This creates the technician earning ledger entry.</p><label className="tech-field">Payment method<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value as typeof paymentMethod)}><option value="CASH">Cash</option><option value="UPI">UPI</option><option value="CARD">Card</option></select></label><button className="tech-button" disabled={busy} onClick={()=>window.confirm(`Record customer payment by ${paymentMethod}?`)&&void run(()=>technicianApi(request).payment(jobId,paymentMethod),"Payment recorded.")}>Record payment</button></div>}
      {job.status==="PAYMENT_COLLECTED"&&!job.jobClosed&&<div className="tech-stack"><div className={customerVerified?"tech-success":"tech-notice"}>{customerVerified?"Customer completion verification is recorded.":"A customer OTP or signature is required before the job can be closed."}</div><button className="tech-button" disabled={busy||!customerVerified} onClick={()=>window.confirm("Close this job and finalize its service record?")&&void run(()=>technicianApi(request).close(jobId),"Job closed.")}>Close job</button></div>}
      {job.jobClosed&&<div className="tech-success">This job is closed.</div>}
      {accepted&&<div className="tech-actions"><Link className="tech-button secondary" href={`/technician/jobs/${encodeURIComponent(jobId)}/job-sheet`}>Open job sheet</Link><Link className="tech-button secondary" href={`/technician/parts?job=${encodeURIComponent(jobId)}`}>Manage parts</Link></div>}
    </section>
  </div>;
}
