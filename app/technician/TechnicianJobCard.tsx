import Link from "next/link";
import type { TechnicianJob } from "@/app/types/technician";

const text = (value: unknown) => typeof value === "string" ? value : "";
export function jobId(job: TechnicianJob) { return text(job._id || job.jobId); }
export function jobCustomer(job: TechnicianJob) { const c = job.customer || job.userId; return typeof c === "object" && c ? c.fullName || "Customer" : "Customer"; }
export function jobService(job: TechnicianJob) { return typeof job.serviceId === "object" && job.serviceId ? job.serviceId.name || job.serviceType || "Service" : job.serviceType || "Service"; }
export function jobAddress(job: TechnicianJob) { const a = job.address || job.addressData; if (!a) return "Address not provided"; return [a.text || a.address || a.street, a.landmark, a.city, a.state, a.zip || a.pincode].filter(Boolean).join(", ") || "Address not provided"; }

export default function TechnicianJobCard({ job, action }: { job: TechnicianJob; action?: React.ReactNode }) {
  const id = jobId(job);
  return <article className="tech-list-item"><div style={{ minWidth: 0 }}><div className="tech-inline"><strong>{jobService(job)}</strong><span className={`tech-badge ${job.status === "COMPLETED" || job.status === "PAYMENT_COLLECTED" ? "green" : job.status === "CANCELLED" ? "red" : "amber"}`}>{job.status.replaceAll("_", " ")}</span></div>
    <div className="tech-muted" style={{ marginTop: 5 }}>{jobCustomer(job)} · {job.preferredVisitDate ? new Date(job.preferredVisitDate).toLocaleDateString() : job.createdAt ? new Date(job.createdAt).toLocaleDateString() : "Date not set"}</div>
    <div className="tech-muted" style={{ marginTop: 3, overflow: "hidden", textOverflow: "ellipsis" }}>{jobAddress(job)}</div></div>
    <div className="tech-inline">{action}<Link className="tech-button secondary" href={`/technician/jobs/${encodeURIComponent(id)}`}>View job</Link></div>
  </article>;
}
