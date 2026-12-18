"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { technicianApi, createIdempotencyKey } from "@/app/lib/technician-api";
import type {
  InventoryPart,
  TechnicianJob,
  TechnicianJobSheet,
  TechnicianPartRequest,
} from "@/app/types/technician";
import { useTechnicianAuth } from "@/app/context/TechnicianAuthContext";
import { jobId, jobService } from "../TechnicianJobCard";

type RequestOperation = "issue" | "consume" | "unused" | "defective";

function availableToResolve(request: TechnicianPartRequest): number {
  return Math.max(
    0,
    request.issuedQuantity - request.consumedQuantity - request.unusedReturnedQuantity - request.defectiveReturnedQuantity,
  );
}

function partOf(request: TechnicianPartRequest): InventoryPart | null {
  return typeof request.sparePartId === "object" ? request.sparePartId : null;
}

export default function TechnicianPartsPage() {
  const { request } = useTechnicianAuth();
  const api = useMemo(() => technicianApi(request), [request]);
  const [jobs, setJobs] = useState<TechnicianJob[]>([]);
  const [selectedJob, setSelectedJob] = useState("");
  const [sheet, setSheet] = useState<TechnicianJobSheet | null>(null);
  const [requests, setRequests] = useState<TechnicianPartRequest[]>([]);
  const [parts, setParts] = useState<InventoryPart[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [visitId, setVisitId] = useState("");
  const [selectedPart, setSelectedPart] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [consumeQuantities, setConsumeQuantities] = useState<Record<string, string>>({});
  const [returnQuantities, setReturnQuantities] = useState<Record<string, string>>({});
  const [serialNumber, setSerialNumber] = useState("");
  const [warrantyMonths, setWarrantyMonths] = useState(0);
  const [selfForm, setSelfForm] = useState({ partName: "", cost: "", quantity: "1", vendor: "", warrantyInfo: "", serialNumber: "", warrantyMonths: "", gstRatePercent: "", hsnCode: "" });
  const [pendingKeys, setPendingKeys] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [partsLoading, setPartsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [total, setTotal] = useState(0);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await api.jobs();
      setJobs(list);
      const requested = new URLSearchParams(window.location.search).get("job");
      const first = list.find((job) => jobId(job) === requested) || list.find((job) => ["EN_ROUTE", "IN_PROGRESS"].includes(job.status) && job.assignmentStatus === "ACCEPTED");
      if (first) setSelectedJob(jobId(first));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load technician jobs.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Load authenticated job choices on mount.
  useEffect(() => { void loadJobs(); }, [loadJobs]);

  const loadSheet = useCallback(async (id: string) => {
    if (!id) {
      setSheet(null);
      setRequests([]);
      return;
    }
    try {
      const [jobSheet, partRequests] = await Promise.all([api.jobSheet(id), api.partRequests(id, 1, 100)]);
      setSheet(jobSheet);
      setRequests(partRequests.data);
      setVisitId((current) => jobSheet.visits.some((visit) => visit._id === current) ? current : jobSheet.visits[0]?._id || "");
    } catch (loadError) {
      setSheet(null);
      setRequests([]);
      setError(loadError instanceof Error ? loadError.message : "Could not load this job sheet and inventory requests.");
    }
  }, [api]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Load the selected job's live parts workflow.
  useEffect(() => { if (selectedJob) void loadSheet(selectedJob); }, [selectedJob, loadSheet]);

  const loadParts = useCallback(async () => {
    setPartsLoading(true);
    setError("");
    try {
      const result = await api.inventory({ q: query, category, page, limit: 20 });
      setParts(result.data);
      setTotal(result.total);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not search spare parts.");
    } finally {
      setPartsLoading(false);
    }
  }, [api, query, category, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadParts(), 250);
    return () => window.clearTimeout(timer);
  }, [loadParts]);

  const refreshJob = async () => {
    if (!selectedJob) return;
    setError("");
    await loadSheet(selectedJob);
  };

  const editable = Boolean(sheet?.editable);
  const visit = sheet?.visits.find((item) => item._id === visitId);

  const requestPart = async () => {
    if (!selectedJob || !visitId || !selectedPart) return;
    const part = parts.find((item) => item._id === selectedPart);
    if (!part) return;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > part.stock) {
      setError(`Quantity must be from 1 to available saleable stock (${part.stock}).`);
      return;
    }
    if (!window.confirm(`Request ${quantity} × ${part.name}? Inventory will be reserved only after admin approval.`)) return;
    const operation = `request:${selectedJob}:${visitId}:${selectedPart}:${quantity}`;
    const idempotencyKey = pendingKeys[operation] || createIdempotencyKey();
    setPendingKeys((current) => ({ ...current, [operation]: idempotencyKey }));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.createPartRequest(selectedJob, { visitId, sparePartId: selectedPart, quantity, idempotencyKey });
      setPendingKeys((current) => { const next = { ...current }; delete next[operation]; return next; });
      setMessage("Inventory request sent for admin approval. No stock has been issued yet.");
      await refreshJob();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not request the part. Retry will reuse the same key.");
    } finally {
      setBusy(false);
    }
  };

  const runRequestOperation = async (partRequest: TechnicianPartRequest, operation: RequestOperation, amount: number, reason?: string) => {
    if (!selectedJob || !Number.isInteger(amount) || amount < 1) {
      setError("Operation quantity must be a positive whole number.");
      return;
    }
    const stockPart = partOf(partRequest);
    const confirmText = operation === "issue"
      ? `Issue ${amount} approved unit(s) to the service visit?`
      : operation === "consume"
        ? `Record ${amount} issued unit(s) as installed/consumed?`
        : operation === "unused"
          ? `Return ${amount} unused unit(s) to sellable inventory?`
          : `Quarantine ${amount} defective unit(s). They will not return to sellable stock.`;
    if (!window.confirm(confirmText)) return;
    const key = `${operation}:${partRequest._id}:${amount}`;
    const idempotencyKey = pendingKeys[key] || createIdempotencyKey();
    setPendingKeys((current) => ({ ...current, [key]: idempotencyKey }));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (operation === "issue") {
        await api.issuePartRequest(selectedJob, partRequest._id, { quantity: amount, idempotencyKey });
      } else if (operation === "consume") {
        if ((stockPart?.warrantyMonths || 0) > 0 && !serialNumber.trim()) {
          throw new Error("Enter the installed part serial number to register its warranty.");
        }
        if (warrantyMonths < 0 || warrantyMonths > 12) throw new Error("Warranty override must be from 0 to 12 months.");
        await api.consumePartRequest(selectedJob, partRequest._id, {
          quantity: amount,
          idempotencyKey,
          ...(serialNumber.trim() ? { serialNumber: serialNumber.trim() } : {}),
          ...(warrantyMonths > 0 ? { warrantyMonths } : {}),
        });
        setSerialNumber("");
        setWarrantyMonths(0);
      } else {
        await api.returnPartRequest(selectedJob, partRequest._id, {
          quantity: amount,
          condition: operation === "unused" ? "UNUSED" : "DEFECTIVE",
          ...(reason ? { reason } : {}),
          idempotencyKey,
        });
        setReturnQuantities((current) => ({ ...current, [partRequest._id]: "" }));
      }
      setPendingKeys((current) => { const next = { ...current }; delete next[key]; return next; });
      setMessage(operation === "issue" ? "Approved inventory issued to the technician." : operation === "consume" ? "Part consumption recorded on the job." : operation === "unused" ? "Unused parts returned to sellable inventory." : "Defective parts moved to quarantine.");
      await refreshJob();
    } catch (operationError) {
      setError(operationError instanceof Error ? operationError.message : "Could not update this request. Retry will reuse the same operation key.");
    } finally {
      setBusy(false);
    }
  };

  const addSelfSourcedPart = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedJob || !visitId) return;
    const months = Number(selfForm.warrantyMonths || 0);
    if ((selfForm.serialNumber.trim() && !months) || (months > 0 && !selfForm.serialNumber.trim())) {
      setError("For self-sourced warranty registration, enter both serial number and warranty months.");
      return;
    }
    if (months > 12) { setError("Self-sourced part warranty cannot exceed 12 months."); return; }
    if (!window.confirm(`Add ${selfForm.quantity} × ${selfForm.partName} as a technician-sourced part?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.addPart(selectedJob, visitId, {
        isThirdParty: true,
        partName: selfForm.partName.trim(),
        cost: Number(selfForm.cost),
        quantity: Number(selfForm.quantity),
        ...(selfForm.gstRatePercent !== "" ? { gstRatePercent: Number(selfForm.gstRatePercent) } : {}),
        ...(selfForm.hsnCode.trim() ? { hsnCode: selfForm.hsnCode.trim().toUpperCase() } : {}),
        ...(selfForm.vendor ? { vendor: selfForm.vendor } : {}),
        ...(selfForm.warrantyInfo ? { warrantyInfo: selfForm.warrantyInfo } : {}),
        ...(selfForm.serialNumber ? { serialNumber: selfForm.serialNumber.trim() } : {}),
        ...(months ? { warrantyMonths: months } : {}),
      });
      setMessage("Technician-sourced part added.");
      setSelfForm({ partName: "", cost: "", quantity: "1", vendor: "", warrantyInfo: "", serialNumber: "", warrantyMonths: "", gstRatePercent: "", hsnCode: "" });
      await refreshJob();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not add the self-sourced part.");
    } finally {
      setBusy(false);
    }
  };

  return <div className="tech-stack">
    <div className="tech-page-head">
      <div><h1>Parts and returns</h1><p>Request Fixxer inventory for admin approval. Technician-sourced parts stay separate from customer shop orders.</p></div>
      <button className="tech-button secondary" onClick={() => void refreshJob()}>Refresh job</button>
    </div>
    {error && <div className="tech-error" role="alert">{error} <button className="tech-button secondary" onClick={() => selectedJob ? void refreshJob() : void loadJobs()}>Retry</button></div>}
    {message && <div className="tech-success" role="status">{message}</div>}

    <section className="tech-card tech-form-grid">
      <label className="tech-field">Service job<select value={selectedJob} disabled={loading} onChange={(event) => setSelectedJob(event.target.value)}><option value="">Select a job</option>{jobs.map((job) => <option key={jobId(job)} value={jobId(job)}>{jobService(job)} · {jobId(job).slice(-7)} · {job.status}</option>)}</select></label>
      <label className="tech-field">Visit<select value={visitId} disabled={!sheet?.visits.length} onChange={(event) => setVisitId(event.target.value)}><option value="">Select a visit</option>{sheet?.visits.map((item) => <option key={item._id} value={item._id}>Visit {item.visitOrder || ""} · {item.status || "IN_PROGRESS"}</option>)}</select></label>
    </section>
    {!loading && !jobs.length && <div className="tech-empty">No technician jobs are available.</div>}
    {!loading && selectedJob && !sheet?.visits.length && <div className="tech-notice">This job has no visits. <Link className="tech-job-link" href={`/technician/jobs/${encodeURIComponent(selectedJob)}/job-sheet`}>Record a visit in the job sheet</Link> before requesting parts.</div>}
    {sheet && !editable && <div className="tech-notice">Parts can only be changed on an accepted, editable job sheet before billing or closure.</div>}

    {Boolean(requests.length) && <section className="tech-card tech-stack">
      <h2 className="tech-section-title">Fixxer inventory request workflow</h2>
      <p className="tech-muted">Approved quantities are reserved. Issued quantities can be consumed, returned as unused, or quarantined as defective.</p>
      <div className="tech-form-grid">
        <label className="tech-field">Installed part serial number<input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} /></label>
        <label className="tech-field">Warranty months override<input type="number" min="0" max="12" value={warrantyMonths} onChange={(event) => setWarrantyMonths(Number(event.target.value))} /></label>
      </div>
      {requests.map((item) => {
        const part = partOf(item);
        const unissued = Math.max(0, item.approvedQuantity - item.issuedQuantity);
        const outstanding = availableToResolve(item);
        const qty = Number(returnQuantities[item._id] || 0);
        const consumeQty = Number(consumeQuantities[item._id] || outstanding);
        const active = ["APPROVED", "PARTIALLY_ISSUED", "ISSUED"].includes(item.status);
        return <div className="tech-list-item" key={item._id}>
          <div className="tech-stack" style={{ width: "100%" }}>
            <div className="tech-row"><strong>{part?.name || "Inventory part"}</strong><span className={`tech-badge ${item.status === "FULFILLED" ? "green" : item.status === "DENIED" ? "amber" : "green"}`}>{item.status.replaceAll("_", " ")}</span></div>
            <div className="tech-muted">Requested {item.requestedQuantity} · Approved {item.approvedQuantity} · Reserved {unissued} · Issued {item.issuedQuantity} · Consumed {item.consumedQuantity} · Unused returned {item.unusedReturnedQuantity} · Defective quarantined {item.defectiveReturnedQuantity}</div>
            <div className="tech-muted">{typeof item.visitId === "object" ? `Visit ${item.visitId.visitOrder || ""}` : "Service visit"} · {part?.sku || part?.partNumber || "No part number"}</div>
            {active && editable && <div className="tech-inline">
              {unissued > 0 && <button className="tech-button" disabled={busy} onClick={() => void runRequestOperation(item, "issue", unissued)}>Issue {unissued} reserved</button>}
              {outstanding > 0 && <>
                <label className="tech-field" style={{ maxWidth: 150 }}>Consume quantity<input type="number" min="1" max={outstanding} step="1" value={consumeQuantities[item._id] ?? String(outstanding)} onChange={(event) => setConsumeQuantities((current) => ({ ...current, [item._id]: event.target.value }))} /></label>
                <button className="tech-button secondary" disabled={busy || !consumeQty || consumeQty > outstanding} onClick={() => void runRequestOperation(item, "consume", consumeQty)}>Record consumption</button>
                <label className="tech-field" style={{ maxWidth: 150 }}>Return quantity<input type="number" min="1" max={outstanding} step="1" value={returnQuantities[item._id] || ""} onChange={(event) => setReturnQuantities((current) => ({ ...current, [item._id]: event.target.value }))} /></label>
                <button className="tech-button secondary" disabled={busy || !Number.isInteger(qty) || qty < 1 || qty > outstanding} onClick={() => void runRequestOperation(item, "unused", qty)}>Return unused</button>
                <button className="tech-button danger" disabled={busy || !Number.isInteger(qty) || qty < 1 || qty > outstanding} onClick={() => { const reason = window.prompt("Describe the defect for the quarantine record:")?.trim(); if (reason) void runRequestOperation(item, "defective", qty, reason); }}>Quarantine defective</button>
              </>}
            </div>}
          </div>
        </div>;
      })}
    </section>}

    {sheet && visit && <section className="tech-card tech-stack">
      <h2 className="tech-section-title">Parts on visit {visit.visitOrder || ""}</h2>
      {!visit.partsUsed?.length && <div className="tech-empty">No consumed or technician-sourced parts are recorded on this visit.</div>}
      {visit.partsUsed?.map((usage) => {
        const part = typeof usage.sparePartId === "object" ? usage.sparePartId : null;
        const inventory = !usage.isThirdParty && usage.sourcedBy === "INVENTORY";
        const requestLinked = Boolean(usage.partRequestId);
        return <div className="tech-list-item" key={usage._id}><div className="tech-stack" style={{ width: "100%" }}>
          <div className="tech-row"><strong>{usage.partName || part?.name || "Part"}</strong><span className={`tech-badge ${inventory ? "green" : "amber"}`}>{inventory ? "FIXXER INVENTORY" : "TECHNICIAN SOURCED"}</span></div>
          <div className="tech-muted">Consumed {usage.quantity} · {usage.serialNumber ? `Serial ${usage.serialNumber}` : "No serial recorded"}{usage.warrantyMonths ? ` · ${usage.warrantyMonths} month warranty` : ""}</div>
          {inventory && requestLinked && <div className="tech-muted">Request linked. Returns are recorded from the request above to keep reserved, consumed, unused, and defective quantities reconciled.</div>}
        </div></div>;
      })}
    </section>}

    <section className="tech-card tech-stack">
      <h2 className="tech-section-title">Browse Fixxer spare parts</h2>
      <div className="tech-form-grid">
        <label className="tech-field">Search parts<input value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} placeholder="Name, SKU or part number" /></label>
        <label className="tech-field">Category<input value={category} onChange={(event) => { setPage(1); setCategory(event.target.value); }} placeholder="Part category" /></label>
      </div>
      {partsLoading ? <div className="tech-state">Searching inventory…</div> : parts.length ? <>
        <div className="tech-list">{parts.map((part) => <div className="tech-list-item" key={part._id}><div><strong>{part.name}</strong><div className="tech-muted">{part.sku || part.partNumber || "No part number"} · {part.partCategory || "Uncategorized"} · ₹{part.price.toLocaleString("en-IN")} · Saleable stock {part.stock}{part.warrantyMonths ? ` · ${part.warrantyMonths} month warranty` : ""}</div></div><button className="tech-button secondary" disabled={!editable || !visitId || busy} onClick={() => setSelectedPart(part._id)}>{selectedPart === part._id ? "Selected" : "Select part"}</button></div>)}</div>
        <div className="tech-row"><span className="tech-muted">{total} result(s) · page {page}</span><div className="tech-inline"><button className="tech-button secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="tech-button secondary" disabled={parts.length === 0} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>
      </> : <div className="tech-empty">No available parts match this search.</div>}
      {selectedPart && <div className="tech-form-grid"><label className="tech-field">Request quantity<input type="number" min="1" max={parts.find((item) => item._id === selectedPart)?.stock || 1} step="1" value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} /></label><div className="tech-inline" style={{ alignSelf: "end" }}><button className="tech-button" disabled={!editable || !visitId || busy} onClick={() => void requestPart()}>Request admin approval</button><button className="tech-button secondary" onClick={() => setSelectedPart("")}>Clear</button></div></div>}
    </section>

    <form className="tech-card tech-stack" onSubmit={addSelfSourcedPart}>
      <h2 className="tech-section-title">Log a technician-sourced part</h2><p className="tech-muted">This separate workflow records a technician-supplied part. It does not reserve or change Fixxer inventory.</p>
      <div className="tech-form-grid">
        <label className="tech-field">Part name<input required value={selfForm.partName} onChange={(event) => setSelfForm({ ...selfForm, partName: event.target.value })} /></label>
        <label className="tech-field">Customer-billed amount (₹)<input type="number" required min="0" step="0.01" value={selfForm.cost} onChange={(event) => setSelfForm({ ...selfForm, cost: event.target.value })} /></label>
        <label className="tech-field">Quantity<input type="number" min="1" step="1" value={selfForm.quantity} onChange={(event) => setSelfForm({ ...selfForm, quantity: event.target.value })} /></label>
        <label className="tech-field">Vendor<input value={selfForm.vendor} onChange={(event) => setSelfForm({ ...selfForm, vendor: event.target.value })} /></label>
        <label className="tech-field">Warranty info<input value={selfForm.warrantyInfo} onChange={(event) => setSelfForm({ ...selfForm, warrantyInfo: event.target.value })} /></label>
        <label className="tech-field">Serial for warranty<input value={selfForm.serialNumber} onChange={(event) => setSelfForm({ ...selfForm, serialNumber: event.target.value })} /></label>
        <label className="tech-field">Warranty months (max 12)<input type="number" min="0" max="12" value={selfForm.warrantyMonths} onChange={(event) => setSelfForm({ ...selfForm, warrantyMonths: event.target.value })} /></label>
        <label className="tech-field">Verified GST rate (%)<input type="number" min="0" max="100" step="0.01" value={selfForm.gstRatePercent} onChange={(event) => setSelfForm({ ...selfForm, gstRatePercent: event.target.value })} /></label>
        <label className="tech-field">Verified HSN code<input value={selfForm.hsnCode} onChange={(event) => setSelfForm({ ...selfForm, hsnCode: event.target.value })} /></label>
      </div>
      <p className="tech-muted">Leave tax details blank if they are not verified. The invoice keeps the customer-billed amount and flags missing tax configuration.</p>
      <button className="tech-button" disabled={!editable || !visitId || busy}>Add technician-sourced part</button>
    </form>
  </div>;
}
