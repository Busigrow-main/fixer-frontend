"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { hasRole, technicianListPath } from "@/app/lib/erp";
import ManageVisitsModal from "../ManageVisitsModal";
import AddPartModal from "../AddPartModal";
import BookingMoney from "@/app/admin/components/BookingMoney";
import StaffSlotModal from "@/app/admin/components/StaffSlotModal";
import { formatIstRange, isFixxerStaff, isRunningJob } from "@/app/lib/admin-schedule";
import { openJobSheet, openRetailInvoice } from "@/app/admin/utils/jobsheet";
import { buildJobSheetDefaults, partsFromVisits } from "@/app/lib/job-sheet-defaults";
import {
  filterAssignableTechnicians,
  isAssignBlockedStatus,
  resolveBookingTechnicianId,
} from "@/app/lib/admin-manage-visits";
import { formatInr } from "@/app/lib/customer-booking";
import { readServiceInvoiceGst } from "@/app/lib/gst";
import { statusOptions } from "@/app/lib/admin-booking-status";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export default function BookingDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { token, user } = useAuth();

  const [booking, setBooking] = useState<any>(null);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [fixxerCode, setFixxerCode] = useState("");
  const [assignError, setAssignError] = useState("");
  const [slotModal, setSlotModal] = useState<{
    mode: "assign" | "reschedule";
    technicianId?: string;
  } | null>(null);

  const [visitModalVisible, setVisitModalVisible] = useState(false);
  const [addPartModalVisible, setAddPartModalVisible] = useState(false);
  const [visits, setVisits] = useState<any[]>([]);
  const [jobDetails, setJobDetails] = useState({
    diagnosis: "",
    workDone: "",
    recommendations: "",
    warrantyPeriod: "60 Days",
    asset: "",
    warrantyCode: "",
    warrantyDesc: "",
    assetSaleDate: "",
    assetExpiryDate: "",
    contractCode: "",
    contractDesc: "",
    contractStartDate: "",
    contractExpiryDate: "",
    visitCategory: "",
    invoiceNumber: "",
  });
  const [productDetails, setProductDetails] = useState({
    brand: "",
    modelNumber: "",
    serialNumber: "",
  });
  const [additionalCharges, setAdditionalCharges] = useState<any[]>([]);
  const [serviceFee, setServiceFee] = useState<number>(0);
  const [serviceProperties, setServiceProperties] = useState({
    serviceType: "REPAIR",
    paymentStatus: "UNPAID",
  });
  const [warranties, setWarranties] = useState<any[]>([]);
  const [serialLookup, setSerialLookup] = useState("");
  const [serialLookupResult, setSerialLookupResult] = useState<any>(null);
  const [reviewRemarks, setReviewRemarks] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const jobSheetRevisionRef = useRef<number>(-1);
  const serverJobRef = useRef<Record<string, string>>({});
  const sheetWriteChain = useRef<Promise<void>>(Promise.resolve());
  const lastSheetPatchRef = useRef("");

  const applyBookingData = useCallback(
    (data: any, opts?: { keepJobEdits?: boolean }) => {
      const sheetPatch = buildJobSheetDefaults({
        bookingId: String(data?._id || id || ""),
        createdAt: data?.createdAt,
        serviceType: data?.serviceType,
        jobDetails: data?.jobDetails,
        parts: partsFromVisits(data?.visits),
      });
      const jobDetailsFilled = { ...(data?.jobDetails || {}), ...sheetPatch };
      const filled = { ...data, jobDetails: jobDetailsFilled };
      setBooking(filled);
      if (filled.visits) {
        setVisits(filled.visits);
      }

      const nextSheet = {
        diagnosis: jobDetailsFilled.diagnosis || "",
        workDone: jobDetailsFilled.workDone || "",
        recommendations: jobDetailsFilled.recommendations || "",
        warrantyPeriod: jobDetailsFilled.warrantyPeriod || "60 Days",
        asset: jobDetailsFilled.asset || "",
        warrantyCode: jobDetailsFilled.warrantyCode || "",
        warrantyDesc: jobDetailsFilled.warrantyDesc || "",
        assetSaleDate: jobDetailsFilled.assetSaleDate || "",
        assetExpiryDate: jobDetailsFilled.assetExpiryDate || "",
        contractCode: jobDetailsFilled.contractCode || "",
        contractDesc: jobDetailsFilled.contractDesc || "",
        contractStartDate: jobDetailsFilled.contractStartDate || "",
        contractExpiryDate: jobDetailsFilled.contractExpiryDate || "",
        visitCategory: jobDetailsFilled.visitCategory || "",
        invoiceNumber: jobDetailsFilled.invoiceNumber || "",
      };
      if (opts?.keepJobEdits) {
        const previousServer = serverJobRef.current;
        setJobDetails((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(nextSheet) as Array<keyof typeof nextSheet>) {
            const oldServer = String(previousServer[key] || "");
            if (String(prev[key] || "") === oldServer) next[key] = nextSheet[key];
          }
          return next;
        });
      } else {
        setJobDetails(nextSheet);
      }

      setProductDetails({
        brand: data.productDetails?.brand || "",
        modelNumber: data.productDetails?.modelNumber || "",
        serialNumber: data.productDetails?.serialNumber || "",
      });

      if (data.invoiceData) {
        setServiceFee(data.invoiceData.serviceTotal || 0);
        setAdditionalCharges(data.invoiceData.additionalCharges || []);
      }
      setServiceProperties({
        serviceType: data.serviceType || "REPAIR",
        paymentStatus: data.paymentStatus || "UNPAID",
      });
      setReviewRemarks(data.reviewRemarks || "");
      jobSheetRevisionRef.current = data.jobSheetRevision ?? 0;
    },
    [id],
  );

  const enqueueSheetWrite = useCallback(
    (fields: Record<string, string>) => {
      const run = sheetWriteChain.current.then(async () => {
        const res = await fetch(`${API}/admin/bookings/${id}/job-details`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify(fields),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || "Failed to save details.");
        }
        const saved = await res.json().catch(() => null);
        if (saved?.jobDetails) serverJobRef.current = saved.jobDetails;
        if (typeof saved?.jobSheetRevision === "number") {
          jobSheetRevisionRef.current = saved.jobSheetRevision;
        }
      });
      sheetWriteChain.current = run.catch(() => undefined);
      return run;
    },
    [token, id],
  );

  const fetchBookingInfo = useCallback(
    async (opts?: { silent?: boolean }) => {
      try {
        const res = await fetch(`${API}/admin/bookings/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        const sheetPatch = buildJobSheetDefaults({
          bookingId: String(data?._id || id || ""),
          createdAt: data?.createdAt,
          serviceType: data?.serviceType,
          jobDetails: data?.jobDetails,
          parts: partsFromVisits(data?.visits),
        });
        const filled = {
          ...data,
          jobDetails: { ...(data?.jobDetails || {}), ...sheetPatch },
        };
        if (!opts?.silent) {
          serverJobRef.current = data?.jobDetails || {};
          applyBookingData(filled);
          const patchKey = JSON.stringify(sheetPatch);
          if (patchKey !== "{}" && lastSheetPatchRef.current !== patchKey) {
            lastSheetPatchRef.current = patchKey;
            void enqueueSheetWrite(sheetPatch);
          }
          return;
        }
        const nextRev = data.jobSheetRevision ?? 0;
        if (nextRev !== jobSheetRevisionRef.current) {
          applyBookingData(filled, { keepJobEdits: true });
          serverJobRef.current = data?.jobDetails || {};
        } else {
          setBooking(filled);
          if (filled.visits) setVisits(filled.visits);
          setJobDetails((prev) => {
            const next = { ...prev };
            let changed = false;
            for (const [key, value] of Object.entries(filled.jobDetails || {})) {
              const serverValue = String(data?.jobDetails?.[key] || "");
              const formValue = String((prev as Record<string, string>)[key] || "");
              if (formValue === serverValue && formValue !== String(value || "")) {
                (next as Record<string, string>)[key] = String(value || "");
                changed = true;
              }
            }
            return changed ? next : prev;
          });
        }
        if (Object.keys(sheetPatch).length) {
          const patchKey = JSON.stringify(sheetPatch);
          if (lastSheetPatchRef.current !== patchKey) {
            lastSheetPatchRef.current = patchKey;
            void enqueueSheetWrite(sheetPatch);
          }
        }
        void fetchWarranties();
      } catch (err) {
        console.error(err);
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [token, id, applyBookingData, enqueueSheetWrite],
  );

  const fetchWarranties = useCallback(async () => {
    if (!token || !id) return;
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/warranties`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWarranties(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error(err);
    }
  }, [token, id]);

  useEffect(() => {
    if (token && id) {
      fetchBookingInfo();
      fetchTechnicians();
      fetchWarranties();
    }
  }, [token, id]);

  // Poll every 5s while detail page is open (pause when tab hidden)
  useEffect(() => {
    if (!token || !id) return;
    const tick = () => {
      if (document.visibilityState === "hidden") return;
      void fetchBookingInfo({ silent: true });
    };
    const timer = setInterval(tick, 5000);
    const onVis = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [token, id, fetchBookingInfo]);

  const fetchTechnicians = async () => {
    try {
      const res = await fetch(`${API}${technicianListPath(user)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data)) setTechnicians(data);
    } catch (err) {
      console.error(err);
    }
  };

  const jobFinished =
    !!booking?.jobClosed ||
    booking?.status === "COMPLETED" ||
    booking?.status === "PAYMENT_COLLECTED";

  const handleQualityReview = async (status: "APPROVED" | "NEEDS_FOLLOW_UP") => {
    if (!token || !id) return;
    if (status === "NEEDS_FOLLOW_UP" && !reviewRemarks.trim()) {
      alert("Add remarks before marking needs follow-up.");
      return;
    }
    setReviewBusy(true);
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/quality-review`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          ...(reviewRemarks.trim() ? { remarks: reviewRemarks.trim() } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Could not save quality review.");
        return;
      }
      applyBookingData(data);
    } catch (err) {
      console.error(err);
      alert("Could not save quality review.");
    } finally {
      setReviewBusy(false);
    }
  };

  const handleCreateCorrective = async () => {
    if (!token || !id) return;
    if (
      !confirm(
        "Create a corrective follow-up booking linked to this job?\n\nThe original paid/completed job will not be changed.",
      )
    ) {
      return;
    }
    setReviewBusy(true);
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/corrective`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Could not create corrective booking.");
        return;
      }
      await fetchBookingInfo();
      if (data?._id) {
        router.push(`/admin/bookings/${data._id}`);
      }
    } catch (err) {
      console.error(err);
      alert("Could not create corrective booking.");
    } finally {
      setReviewBusy(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    const needsTechnician = ["ASSIGNED", "EN_ROUTE", "IN_PROGRESS"].includes(newStatus);
    const hasTechnician = !!(booking?.technicianId?._id || booking?.technicianId);
    if (needsTechnician && !hasTechnician) {
      setAssignError(
        "Assign a technician before setting status to ASSIGNED. Use the Assigned Technician control.",
      );
      return;
    }
    if (
      ["PENDING", "CONFIRMED"].includes(newStatus) &&
      hasTechnician &&
      !confirm(`Moving this job to ${newStatus} removes the assigned technician. Continue?`)
    ) {
      return;
    }
    if (newStatus === "COMPLETED" && !/^\d{6}$/.test(fixxerCode.replace(/\D/g, ""))) {
      alert("Enter the customer's 6-digit FIXXER CODE before closing the job.");
      return;
    }
    setUpdating(true);
    setAssignError("");
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/status`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          ...(newStatus === "COMPLETED" ? { fixxerCode: fixxerCode.replace(/\D/g, "") } : {}),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.message || "Could not update the status.");
        return;
      }
      fetchBookingInfo();
      fetchTechnicians();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const handleUnassignTechnician = async () => {
    if (!confirm("Remove the technician from this job? They will be free for other work.")) return;
    setUpdating(true);
    setAssignError("");
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/unassign`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAssignError(
          (typeof data?.message === "string" && data.message) || "Could not unassign technician.",
        );
        return;
      }
      await fetchBookingInfo({ silent: true });
      fetchTechnicians();
    } catch (err) {
      console.error(err);
      setAssignError(err instanceof Error ? err.message : "Could not unassign technician.");
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignTechnician = async (technicianId: string) => {
    if (!technicianId) {
      await handleUnassignTechnician();
      return;
    }
    // Fixxer staff are scheduled into a time slot first.
    if (isFixxerStaff(technicians.find((t) => t._id === technicianId))) {
      setAssignError("");
      setSlotModal({ mode: "assign", technicianId });
      return;
    }
    setUpdating(true);
    setAssignError("");
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/assign`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ technicianId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          (typeof data?.message === "string" && data.message) ||
          (Array.isArray(data?.message) ? data.message.join(", ") : "") ||
          "Could not assign technician.";
        setAssignError(message);
        return;
      }
      await fetchBookingInfo({ silent: true });
      fetchTechnicians();
    } catch (err) {
      console.error(err);
      setAssignError(err instanceof Error ? err.message : "Could not assign technician.");
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateJobDetails = async () => {
    // Diff against the last saved sheet so auto-filled defaults are persisted.
    const serverJob = serverJobRef.current || {};
    const changedFields: Record<string, string> = {};
    for (const [key, value] of Object.entries(jobDetails)) {
      if ((value || "") !== (serverJob[key] || "")) {
        changedFields[key] = value as string;
      }
    }
    if (Object.keys(changedFields).length === 0) {
      alert("No changes to save.");
      return;
    }
    setUpdating(true);
    try {
      await enqueueSheetWrite(changedFields);
      fetchBookingInfo();
      alert("Job Sheet details saved successfully.");
    } catch (err) {
      console.error(err);
      alert("Failed to save details.");
    } finally {
      setUpdating(false);
    }
  };

  const handleSerialLookup = async () => {
    if (!serialLookup.trim()) return;
    try {
      const res = await fetch(
        `${API}/admin/warranties?serial=${encodeURIComponent(serialLookup.trim())}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = await res.json();
      setSerialLookupResult(data);
    } catch (err) {
      console.error(err);
      setSerialLookupResult({ found: false });
    }
  };

  const handleFinalizeInvoice = async () => {
    const code = fixxerCode.replace(/\D/g, "");
    if (!/^\d{6}$/.test(code)) {
      alert("Enter the customer's 6-digit FIXXER CODE before closing the bill.");
      return;
    }
    if (
      !confirm(
        "Are you sure you want to finalize this bill? This will lock the invoice and notify the customer.",
      )
    )
      return;
    setUpdating(true);
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/finalize-invoice`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ fixxerCode: code }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.message || "Failed to finalize.");
        return;
      }
      fetchBookingInfo();
      alert("Service Completed and Bill Sent to User.");
    } catch (err) {
      console.error(err);
      alert("Failed to finalize.");
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateProductDetails = async () => {
    const serverProd = booking?.productDetails || {};
    const changedFields: Record<string, string> = {};
    for (const [key, value] of Object.entries(productDetails)) {
      if ((value || "") !== (serverProd[key] || "")) {
        changedFields[key] = value as string;
      }
    }
    if (Object.keys(changedFields).length === 0) {
      alert("No changes to save.");
      return;
    }
    setUpdating(true);
    try {
      const res = await fetch(`${API}/admin/bookings/${id}/product-details`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(changedFields),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || "Failed to save product details.");
        return;
      }
      fetchBookingInfo();
      alert("Product details saved.");
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateServiceProperties = async (props: any) => {
    setUpdating(true);
    try {
      await fetch(`${API}/admin/bookings/${id}/service-properties`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(props),
      });
      fetchBookingInfo();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveInvoiceManual = async () => {
    setUpdating(true);
    try {
      await fetch(`${API}/admin/bookings/${id}/invoice-manual`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ serviceTotal: serviceFee, additionalCharges }),
      });
      fetchBookingInfo();
      alert("Invoice updated successfully.");
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const getWarrantyStatus = () => {
    if (!booking.warrantyExpiry) return null;
    const expiry = new Date(booking.warrantyExpiry);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return { label: "Expired", color: "#64748b", bg: "#f1f5f9" };
    return { label: `Active (${diffDays} Days Left)`, color: "#16a34a", bg: "#f0fdf4" };
  };

  if (loading) return <div style={{ padding: 40 }}>Loading booking details...</div>;
  if (!booking) return <div style={{ padding: 40 }}>Booking not found.</div>;

  const liveFromTech = ["EN_ROUTE", "IN_PROGRESS"].includes(booking.status) && !booking.isBilled;
  const currentTechnicianId = resolveBookingTechnicianId(booking.technicianId);
  const currentTechnician = technicians.find(
    (technician) => technician._id === currentTechnicianId,
  );
  const currentIsFixxerStaff = isFixxerStaff(currentTechnician || booking.technicianId);
  const runningJob = isRunningJob(booking.status);
  const assignmentBlocked = booking.isBilled || isAssignBlockedStatus(booking.status);
  const partnerTechnicians = filterAssignableTechnicians(technicians, currentTechnicianId);
  const sheetLocked = Boolean(booking.sheetLockedAt);
  const isAdmin = user?.role === "ADMIN";
  const canDispatch = hasRole(user, "DISPATCH");
  // The job sheet and bill can be changed by admins only, as the API requires.
  const sheetReadOnly = !isAdmin || Boolean(booking.isBilled || liveFromTech || sheetLocked);
  const lastSheetUpdate = booking.jobSheetUpdatedAt
    ? new Date(booking.jobSheetUpdatedAt).toLocaleTimeString()
    : null;

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: 24, padding: "0 8px", maxWidth: 900 }}
    >
      {sheetLocked && (
        <div
          style={{
            background: "rgba(220, 38, 38, 0.08)",
            border: "1px solid rgba(220, 38, 38, 0.3)",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Sheet locked{booking.sheetLockedBy ? ` by ${booking.sheetLockedBy}` : ""} · editing
          disabled
        </div>
      )}
      {liveFromTech && !sheetLocked ? (
        <div
          style={{
            background: "rgba(212, 143, 14, 0.12)",
            border: "1px solid rgba(212, 143, 14, 0.35)",
            color: "#92400e",
            padding: "12px 16px",
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Live from technician
          {booking.jobSheetUpdatedBy === "TECHNICIAN" ? " · technician editing" : ""}
          {lastSheetUpdate ? ` · last update ${lastSheetUpdate}` : ""}
          {" · sheet fields are read-only until the job leaves mid-job status"}
        </div>
      ) : null}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => router.back()}>
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <h1 style={{ fontSize: 24, margin: 0 }}>
                Service #{booking._id.slice(-6).toUpperCase()}
              </h1>
              {booking.serviceType === "WARRANTY_CHECK" && (
                <span className="admin-badge admin-badge-warning">WARRANTY CLAIM</span>
              )}
              {getWarrantyStatus() && (
                <span
                  style={{
                    padding: "4px 12px",
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 600,
                    color: getWarrantyStatus()?.color,
                    backgroundColor: getWarrantyStatus()?.bg,
                    border: `1px solid ${getWarrantyStatus()?.color}44`,
                  }}
                >
                  Warranty: {getWarrantyStatus()?.label}
                </span>
              )}
            </div>
            <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 4 }}>
              Created on {new Date(booking.createdAt).toLocaleString()}
            </p>
            {booking.parentId && (
              <p style={{ fontSize: 13, marginTop: 4 }}>
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 14, verticalAlign: "middle", marginRight: 4 }}
                >
                  link
                </span>
                Original Service:{" "}
                <a
                  href={`/admin/bookings/${booking.parentId}`}
                  style={{ color: "var(--admin-primary)", fontWeight: 600 }}
                >
                  #{booking.parentId.slice(-6).toUpperCase()}
                </a>
              </p>
            )}
            {booking.claimBookingIds && booking.claimBookingIds.length > 0 && (
              <div
                style={{ fontSize: 13, marginTop: 4, display: "flex", gap: 8, flexWrap: "wrap" }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 14, verticalAlign: "middle" }}
                >
                  history
                </span>
                <span>Warranty Claims:</span>
                {booking.claimBookingIds.map((cid: any) => (
                  <a
                    key={String(cid)}
                    href={`/admin/bookings/${cid}`}
                    style={{ color: "var(--admin-primary)", fontWeight: 600 }}
                  >
                    #{String(cid).slice(-6).toUpperCase()}
                  </a>
                ))}
              </div>
            )}
            {booking.correctiveBookingIds && booking.correctiveBookingIds.length > 0 && (
              <div
                style={{ fontSize: 13, marginTop: 4, display: "flex", gap: 8, flexWrap: "wrap" }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 14, verticalAlign: "middle" }}
                >
                  build_circle
                </span>
                <span>Corrective Jobs:</span>
                {booking.correctiveBookingIds.map((cid: any) => (
                  <a
                    key={String(cid)}
                    href={`/admin/bookings/${cid}`}
                    style={{ color: "var(--admin-primary)", fontWeight: 600 }}
                  >
                    #{String(cid).slice(-6).toUpperCase()}
                  </a>
                ))}
              </div>
            )}
            {(booking.reviewStatus || jobFinished) && (
              <p style={{ fontSize: 13, marginTop: 4 }}>
                Quality review: <strong>{booking.reviewStatus || "PENDING"}</strong>
                {booking.reviewedAt
                  ? ` · ${new Date(booking.reviewedAt).toLocaleString("en-IN")}`
                  : ""}
              </p>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button className="admin-btn admin-btn-secondary" onClick={() => openJobSheet(booking)}>
            <span className="material-symbols-outlined">print</span> Job Sheet
          </button>
          <button
            className="admin-btn admin-btn-secondary"
            onClick={() => openRetailInvoice(booking)}
          >
            <span className="material-symbols-outlined">receipt_long</span> Tax Invoice
          </button>
          {canDispatch && (
            <button
              className="admin-btn admin-btn-ghost admin-btn-sm"
              onClick={() => setVisitModalVisible(true)}
            >
              <span className="material-symbols-outlined">calendar_month</span> Manage Visits
            </button>
          )}
          {isAdmin && (
            <button
              className="admin-btn admin-btn-primary"
              onClick={() => setAddPartModalVisible(true)}
            >
              <span className="material-symbols-outlined">build</span> Add Part
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Product & Service Info */}
          <div className="admin-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                }}
              >
                Product & Service Details
              </h3>
              <button
                className="admin-btn admin-btn-ghost admin-btn-sm"
                onClick={handleUpdateProductDetails}
                disabled={updating || sheetReadOnly}
              >
                {updating ? "Saving..." : "Save Info"}
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label className="admin-label">Brand</label>
                <input
                  className="admin-input"
                  placeholder="e.g. Samsung"
                  value={productDetails.brand}
                  onChange={(e) => setProductDetails({ ...productDetails, brand: e.target.value })}
                  disabled={sheetReadOnly}
                />
              </div>
              <div>
                <label className="admin-label">Model Number</label>
                <input
                  className="admin-input"
                  placeholder="e.g. RF28"
                  value={productDetails.modelNumber}
                  onChange={(e) =>
                    setProductDetails({ ...productDetails, modelNumber: e.target.value })
                  }
                  disabled={sheetReadOnly}
                />
              </div>
              <div>
                <label className="admin-label">Serial Number</label>
                <input
                  className="admin-input"
                  placeholder="e.g. SN-998811"
                  value={productDetails.serialNumber}
                  onChange={(e) =>
                    setProductDetails({ ...productDetails, serialNumber: e.target.value })
                  }
                  disabled={sheetReadOnly}
                />
                {productDetails.serialNumber && (
                  <Link
                    href={`/admin/appliance-mappings?serial=${encodeURIComponent(productDetails.serialNumber)}&phone=${encodeURIComponent(booking.contactPhone || booking.userId?.phone || "")}`}
                    style={{
                      fontSize: 11,
                      color: "var(--admin-info)",
                      marginTop: 6,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                      qr_code_2
                    </span>
                    Manage serial mapping
                  </Link>
                )}
              </div>
              <div>
                <label className="admin-label">Service Category</label>
                <div
                  style={{
                    fontSize: 13,
                    height: 40,
                    display: "flex",
                    alignItems: "center",
                    opacity: 0.7,
                  }}
                >
                  {booking.serviceId?.name}
                </div>
              </div>
            </div>
          </div>

          {/* Job Sheet Editor */}

          {/* Customer Details */}
          <div className="admin-card">
            <h3
              style={{
                fontSize: 14,
                textTransform: "uppercase",
                letterSpacing: 1,
                color: "var(--admin-text-muted)",
                marginBottom: 16,
              }}
            >
              Customer Details
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
              <div>
                <strong style={{ color: "var(--admin-text-dim)" }}>Name:</strong>{" "}
                {booking.userId?.fullName || "—"}
              </div>
              <div>
                <strong style={{ color: "var(--admin-text-dim)" }}>Phone:</strong>{" "}
                {booking.contactPhone || booking.userId?.phone}
              </div>
              {booking.addressData && (
                <div>
                  <strong style={{ color: "var(--admin-text-dim)" }}>Address:</strong>{" "}
                  {booking.addressData.text} (Pincode: {booking.addressData.zip})
                </div>
              )}
            </div>
          </div>

          {/* Cancellation Details */}
          {booking.status === "CANCELLED" && (
            <div
              className="admin-card"
              style={{
                border: "1px solid rgba(220, 38, 38, 0.25)",
                background: "rgba(220, 38, 38, 0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{
                    color: "#dc2626",
                    fontSize: 20,
                  }}
                >
                  cancel
                </span>

                <h3
                  style={{
                    fontSize: 14,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    color: "#dc2626",
                    margin: 0,
                  }}
                >
                  Cancellation Details
                </h3>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  fontSize: 13,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: 0.6,
                      color: "var(--admin-text-muted)",
                      marginBottom: 6,
                    }}
                  >
                    Cancellation Reason
                  </div>

                  <div
                    style={{
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "var(--admin-surface-2)",
                      border: "1px solid var(--admin-border)",
                      lineHeight: 1.5,
                      color: "var(--admin-text)",
                      wordBreak: "break-word",
                    }}
                  >
                    {booking.cancellationReason || "No reason provided"}
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: 0.6,
                      color: "var(--admin-text-muted)",
                      marginBottom: 4,
                    }}
                  >
                    Cancelled At
                  </div>

                  <div style={{ color: "var(--admin-text-dim)" }}>
                    {booking.cancelledAt ? new Date(booking.cancelledAt).toLocaleString() : "—"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Job Sheet Editor */}
          <div className="admin-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                }}
              >
                Job Sheet Entries
              </h3>
              <button
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={handleUpdateJobDetails}
                disabled={updating || sheetReadOnly}
              >
                {updating ? "Saving..." : "Save Entries"}
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label className="admin-label">Diagnosis / Problem Found</label>
                <textarea
                  className="admin-input"
                  placeholder="e.g. Compressor winding burnt, Gas leak in evaporator"
                  style={{ minHeight: 80 }}
                  value={jobDetails.diagnosis}
                  onChange={(e) => setJobDetails({ ...jobDetails, diagnosis: e.target.value })}
                  disabled={sheetReadOnly}
                />
              </div>
              <div>
                <label className="admin-label">Action Taken / Work Done</label>
                <textarea
                  className="admin-input"
                  placeholder="e.g. Replaced compressor, Gas refilled, Tested OK"
                  style={{ minHeight: 80 }}
                  value={jobDetails.workDone}
                  onChange={(e) => setJobDetails({ ...jobDetails, workDone: e.target.value })}
                  disabled={sheetReadOnly}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label className="admin-label">Technician Recommendations</label>
                  <input
                    className="admin-input"
                    placeholder="e.g. Clean filters weekly"
                    value={jobDetails.recommendations}
                    onChange={(e) =>
                      setJobDetails({ ...jobDetails, recommendations: e.target.value })
                    }
                    disabled={sheetReadOnly}
                  />
                </div>
                <div>
                  <label className="admin-label">Warranty Period</label>
                  <input
                    className="admin-input"
                    placeholder="e.g. 60 Days"
                    value={jobDetails.warrantyPeriod}
                    onChange={(e) =>
                      setJobDetails({ ...jobDetails, warrantyPeriod: e.target.value })
                    }
                    disabled={sheetReadOnly}
                  />
                </div>
              </div>

              <div
                style={{
                  padding: "12px 0",
                  borderTop: "1px solid var(--admin-border)",
                  marginTop: 8,
                }}
              >
                <h4
                  style={{
                    fontSize: 12,
                    textTransform: "uppercase",
                    color: "var(--admin-text-muted)",
                    marginBottom: 12,
                  }}
                >
                  Asset & Warranty Details
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="admin-label">Asset</label>
                    <input
                      className="admin-input"
                      value={jobDetails.asset}
                      onChange={(e) => setJobDetails({ ...jobDetails, asset: e.target.value })}
                      placeholder="Asset ID / Name"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Invoice Number</label>
                    <input
                      className="admin-input"
                      value={jobDetails.invoiceNumber}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, invoiceNumber: e.target.value })
                      }
                      placeholder="INV-2026-..."
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Warranty Code</label>
                    <input
                      className="admin-input"
                      value={jobDetails.warrantyCode}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, warrantyCode: e.target.value })
                      }
                      placeholder="W-990"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Warranty Desc</label>
                    <input
                      className="admin-input"
                      value={jobDetails.warrantyDesc}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, warrantyDesc: e.target.value })
                      }
                      placeholder="Manufacturer Standard"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Asset Sale Date</label>
                    <input
                      className="admin-input"
                      value={jobDetails.assetSaleDate}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, assetSaleDate: e.target.value })
                      }
                      placeholder="DD/MM/YYYY"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Asset Expiry Date</label>
                    <input
                      className="admin-input"
                      value={jobDetails.assetExpiryDate}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, assetExpiryDate: e.target.value })
                      }
                      placeholder="DD/MM/YYYY"
                      disabled={sheetReadOnly}
                    />
                  </div>
                </div>
              </div>

              <div style={{ padding: "12px 0", borderTop: "1px solid var(--admin-border)" }}>
                <h4
                  style={{
                    fontSize: 12,
                    textTransform: "uppercase",
                    color: "var(--admin-text-muted)",
                    marginBottom: 12,
                  }}
                >
                  Contract & Category
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="admin-label">Contract Code</label>
                    <input
                      className="admin-input"
                      value={jobDetails.contractCode}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, contractCode: e.target.value })
                      }
                      placeholder="C-100"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Contract Desc</label>
                    <input
                      className="admin-input"
                      value={jobDetails.contractDesc}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, contractDesc: e.target.value })
                      }
                      placeholder="Annual Maintenance"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Contract Start Date</label>
                    <input
                      className="admin-input"
                      value={jobDetails.contractStartDate}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, contractStartDate: e.target.value })
                      }
                      placeholder="DD/MM/YYYY"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Contract Expiry Date</label>
                    <input
                      className="admin-input"
                      value={jobDetails.contractExpiryDate}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, contractExpiryDate: e.target.value })
                      }
                      placeholder="DD/MM/YYYY"
                      disabled={sheetReadOnly}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Visit Category</label>
                    <input
                      className="admin-input"
                      value={jobDetails.visitCategory}
                      onChange={(e) =>
                        setJobDetails({ ...jobDetails, visitCategory: e.target.value })
                      }
                      placeholder="Standard / Breakdown"
                      disabled={sheetReadOnly}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Visits History */}
          <div className="admin-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                }}
              >
                Visits History
              </h3>
              {canDispatch && (
                <button
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  onClick={() => setVisitModalVisible(true)}
                  disabled={booking.isBilled}
                >
                  + Manage Visits
                </button>
              )}
            </div>
            {visits.length === 0 ? (
              <div style={{ color: "var(--admin-text-dim)", fontSize: 13 }}>
                No visits recorded yet.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {visits.map((vis, i) => (
                  <div
                    key={vis._id || `visit-${i}`}
                    style={{
                      border: "1px solid var(--admin-border)",
                      borderRadius: 8,
                      padding: 12,
                    }}
                  >
                    <div
                      style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}
                    >
                      <strong style={{ fontSize: 13 }}>
                        Visit #{vis.visitOrder}{" "}
                        <span style={{ color: "var(--admin-text-dim)", fontWeight: "normal" }}>
                          ({vis.status})
                        </span>
                      </strong>
                      <span style={{ fontSize: 12, color: "var(--admin-text-dim)" }}>
                        {new Date(vis.scheduledDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>
                      <strong>Description:</strong> {vis.jobDescription || "—"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(booking.originalParts?.length ?? 0) > 0 && (
            <div className="admin-card">
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                  marginBottom: 16,
                }}
              >
                Previously installed parts (original job)
              </h3>
              <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--admin-border)", textAlign: "left" }}>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Part</th>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Serial</th>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Warranty</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.originalParts.map((p: any) => (
                    <tr key={p.usageId} style={{ borderBottom: "1px solid var(--admin-border)" }}>
                      <td style={{ padding: "10px 0", fontWeight: 500 }}>{p.partName}</td>
                      <td style={{ padding: "10px 0", fontFamily: "monospace", fontSize: 12 }}>
                        {p.serialNumber || "—"}
                      </td>
                      <td style={{ padding: "10px 0" }}>
                        {p.covered ? (
                          <span className="admin-badge admin-badge-success" style={{ zoom: 0.85 }}>
                            Covered — replace free
                          </span>
                        ) : (
                          <span className="admin-badge" style={{ zoom: 0.85 }}>
                            {p.warrantyStatus}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Spare Parts Consumed */}
          <div className="admin-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                }}
              >
                Spare Parts Consumed
              </h3>
              {isAdmin && (
                <button
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  onClick={() => setAddPartModalVisible(true)}
                >
                  + Add Part
                </button>
              )}
            </div>
            {(() => {
              const allParts = visits.flatMap((v) => v.partsUsed || []);
              if (allParts.length === 0) {
                return (
                  <div style={{ color: "var(--admin-text-dim)", fontSize: 13 }}>No parts used.</div>
                );
              }
              return (
                <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
                  <thead>
                    <tr
                      style={{ borderBottom: "1px solid var(--admin-border)", textAlign: "left" }}
                    >
                      <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>
                        Part Name
                      </th>
                      <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Serial</th>
                      <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>
                        Installed
                      </th>
                      <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Type</th>
                      <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Qty</th>
                      <th
                        style={{
                          paddingBottom: 8,
                          textAlign: "right",
                          color: "var(--admin-text-muted)",
                        }}
                      >
                        Cost
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {allParts.map((p: any, idx: number) => {
                      const isSelf = p.isThirdParty || p.sourcedBy === "SELF";
                      return (
                        <tr
                          key={p._id || `part-${idx}`}
                          style={{ borderBottom: "1px solid var(--admin-border)" }}
                        >
                          <td style={{ padding: "12px 0", fontWeight: 500 }}>
                            {isSelf
                              ? p.partName
                              : p.sparePartId?.name || p.partName || p.sparePartId}
                            {isSelf && !p.warrantyCovered ? (
                              <div
                                style={{
                                  fontSize: 11,
                                  color: "var(--admin-text-dim)",
                                  marginTop: 2,
                                }}
                              >
                                ₹100 tech fee{p.platformFeeApplied ? " · applied" : " · pending"}
                              </div>
                            ) : null}
                          </td>
                          <td style={{ padding: "12px 0", fontFamily: "monospace", fontSize: 12 }}>
                            {p.serialNumber || "—"}
                            {p.warrantyMonths ? (
                              <div style={{ fontSize: 11, color: "var(--admin-text-dim)" }}>
                                {p.warrantyMonths} mo
                              </div>
                            ) : null}
                          </td>
                          <td style={{ padding: "12px 0", fontSize: 12 }}>
                            {p.installedAt ? new Date(p.installedAt).toLocaleDateString() : "—"}
                          </td>
                          <td style={{ padding: "12px 0" }}>
                            {isSelf ? (
                              <span
                                className="admin-badge admin-badge-warning"
                                style={{ zoom: 0.8 }}
                              >
                                Self
                              </span>
                            ) : (
                              <span
                                className="admin-badge admin-badge-success"
                                style={{ zoom: 0.8 }}
                              >
                                Inventory
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "12px 0" }}>{p.quantity || 1}</td>
                          <td style={{ padding: "12px 0", textAlign: "right", fontWeight: 600 }}>
                            {p.warrantyCovered
                              ? "Warranty ₹0"
                              : `₹${((Number(p.cost) || 0) * (Number(p.quantity) || 1)).toLocaleString("en-IN")}`}
                            {!p.warrantyCovered && Number(p.quantity) > 1 ? (
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 500,
                                  color: "var(--admin-text-dim)",
                                }}
                              >
                                ₹{p.cost} × {p.quantity}
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              );
            })()}
          </div>

          {/* Part & Service Warranties */}
          <div className="admin-card">
            <h3
              style={{
                fontSize: 14,
                textTransform: "uppercase",
                letterSpacing: 1,
                color: "var(--admin-text-muted)",
                marginBottom: 16,
              }}
            >
              Warranties
            </h3>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <input
                className="admin-input"
                style={{ flex: 1 }}
                placeholder="Lookup by part serial…"
                value={serialLookup}
                onChange={(e) => setSerialLookup(e.target.value.toUpperCase())}
              />
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={handleSerialLookup}
              >
                Lookup
              </button>
            </div>
            {serialLookupResult ? (
              <div
                style={{
                  fontSize: 13,
                  marginBottom: 16,
                  padding: 12,
                  background: "var(--admin-surface-2)",
                  borderRadius: 8,
                }}
              >
                {serialLookupResult.found && serialLookupResult.warranty ? (
                  <>
                    <div>
                      <strong>{serialLookupResult.warranty.serialNumber}</strong> ·{" "}
                      {serialLookupResult.warranty.status}
                    </div>
                    <div style={{ color: "var(--admin-text-dim)", marginTop: 4 }}>
                      {serialLookupResult.warranty.partName || "Part"} ·{" "}
                      {new Date(serialLookupResult.warranty.startDate).toLocaleDateString()} →{" "}
                      {new Date(serialLookupResult.warranty.endDate).toLocaleDateString()}
                    </div>
                    {serialLookupResult.warranty.bookingId && (
                      <a
                        href={`/admin/bookings/${serialLookupResult.warranty.bookingId?._id || serialLookupResult.warranty.bookingId}`}
                        style={{ color: "var(--admin-primary)", fontWeight: 600 }}
                      >
                        Open booking
                      </a>
                    )}
                  </>
                ) : (
                  <span style={{ color: "var(--admin-text-dim)" }}>
                    No warranty found for that serial.
                  </span>
                )}
              </div>
            ) : null}
            {warranties.length === 0 ? (
              <div style={{ color: "var(--admin-text-dim)", fontSize: 13 }}>
                No warranties registered yet (created when job is completed).
              </div>
            ) : (
              <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--admin-border)", textAlign: "left" }}>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Type</th>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>
                      Serial / Desc
                    </th>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Start</th>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>End</th>
                    <th style={{ paddingBottom: 8, color: "var(--admin-text-muted)" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {warranties.map((w: any) => (
                    <tr key={w._id} style={{ borderBottom: "1px solid var(--admin-border)" }}>
                      <td style={{ padding: "10px 0" }}>{w.type}</td>
                      <td style={{ padding: "10px 0" }}>
                        {w.serialNumber || w.description || "—"}
                        {w.partName ? (
                          <div style={{ fontSize: 11, color: "var(--admin-text-dim)" }}>
                            {w.partName}
                          </div>
                        ) : null}
                      </td>
                      <td style={{ padding: "10px 0" }}>
                        {w.startDate ? new Date(w.startDate).toLocaleDateString() : "—"}
                      </td>
                      <td style={{ padding: "10px 0" }}>
                        {w.endDate ? new Date(w.endDate).toLocaleDateString() : "—"}
                      </td>
                      <td style={{ padding: "10px 0" }}>{w.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <BookingMoney booking={booking} onChange={fetchBookingInfo} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Actions Panel */}
          <div className="admin-card" style={{ background: "var(--admin-surface-2)" }}>
            <h3
              style={{
                fontSize: 14,
                textTransform: "uppercase",
                letterSpacing: 1,
                color: "var(--admin-text-muted)",
                marginBottom: 12,
              }}
            >
              Change history
            </h3>
            <p style={{ fontSize: 12, color: "var(--admin-text-dim)", marginBottom: 12 }}>
              Append-only audit of assignment, status, price, parts, warranty and review.
              Corrections create new events.
            </p>
            {Array.isArray(booking.changeHistory) && booking.changeHistory.length > 0 ? (
              <div style={{ display: "grid", gap: 8, maxHeight: 320, overflowY: "auto" }}>
                {[...booking.changeHistory].reverse().map((entry: any, index: number) => {
                  const actor =
                    typeof entry.actorId === "object" && entry.actorId
                      ? entry.actorId.fullName || entry.actorId.phone
                      : entry.actorRole || "SYSTEM";
                  const prev =
                    entry.previous == null
                      ? "—"
                      : typeof entry.previous === "object"
                        ? JSON.stringify(entry.previous)
                        : String(entry.previous);
                  const next =
                    entry.next == null
                      ? "—"
                      : typeof entry.next === "object"
                        ? JSON.stringify(entry.next)
                        : String(entry.next);
                  return (
                    <div
                      key={`${entry.at}-${entry.field}-${index}`}
                      style={{
                        fontSize: 12,
                        padding: 8,
                        borderRadius: 8,
                        background: "var(--admin-surface)",
                        border: "1px solid var(--admin-border)",
                      }}
                    >
                      <strong>{entry.field}</strong>
                      {entry.at ? ` · ${new Date(entry.at).toLocaleString("en-IN")}` : ""}
                      <div style={{ marginTop: 4, color: "var(--admin-text-dim)" }}>
                        {actor} · {prev} → {next}
                      </div>
                      {entry.reason ? <div style={{ marginTop: 4 }}>{entry.reason}</div> : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>
                No critical changes recorded yet.
              </p>
            )}
          </div>

          {(booking.opsPendingReason || booking.opsPartsWait) && (
            <div className="admin-card" style={{ background: "var(--admin-surface-2)" }}>
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                  marginBottom: 12,
                }}
              >
                Pending / Overdue
              </h3>
              <p style={{ fontSize: 13, marginBottom: 8 }}>
                <strong>{booking.opsPendingReason || "PARTS_WAIT"}</strong>
                {booking.opsFirstPendingAt
                  ? ` · since ${new Date(booking.opsFirstPendingAt).toLocaleString("en-IN")}`
                  : ""}
              </p>
              <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginBottom: 12 }}>
                Next: {booking.opsNextAction || "—"}
              </p>
              <Link href="/admin/ops" className="admin-btn admin-btn-secondary admin-btn-sm">
                Open overdue queue
              </Link>
            </div>
          )}

          {jobFinished && hasRole(user, "SUPERVISOR") ? (
            <div className="admin-card" style={{ background: "var(--admin-surface-2)" }}>
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                  marginBottom: 16,
                }}
              >
                Supervisor Quality Review
              </h3>
              <p style={{ fontSize: 12, color: "var(--admin-text-dim)", marginBottom: 12 }}>
                Review does not change payment, completion, warranty, or earnings on this job.
              </p>
              <div style={{ marginBottom: 12, fontSize: 13 }}>
                <strong>Status:</strong> {booking.reviewStatus || "PENDING"}
                {booking.reviewedBy ? (
                  <>
                    <br />
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      Reviewer:{" "}
                      {typeof booking.reviewedBy === "object"
                        ? booking.reviewedBy.fullName || booking.reviewedBy.phone || "Admin"
                        : "Admin"}
                    </span>
                  </>
                ) : null}
                {booking.reviewedAt ? (
                  <>
                    <br />
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      Reviewed: {new Date(booking.reviewedAt).toLocaleString("en-IN")}
                    </span>
                  </>
                ) : null}
              </div>
              <label className="admin-label">Remarks</label>
              <textarea
                className="admin-input"
                rows={3}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                placeholder="Required for needs follow-up"
                style={{ marginBottom: 12 }}
              />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-primary admin-btn-sm"
                  disabled={reviewBusy}
                  onClick={() => handleQualityReview("APPROVED")}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  disabled={reviewBusy}
                  onClick={() => handleQualityReview("NEEDS_FOLLOW_UP")}
                >
                  Needs follow-up
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  disabled={reviewBusy}
                  onClick={handleCreateCorrective}
                >
                  Create corrective job
                </button>
              </div>
              {Array.isArray(booking.reviewHistory) && booking.reviewHistory.length > 0 ? (
                <div style={{ marginTop: 16 }}>
                  <div className="admin-label">Review history</div>
                  <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                    {[...booking.reviewHistory].reverse().map((entry: any, index: number) => (
                      <div
                        key={`${entry.at}-${index}`}
                        style={{
                          fontSize: 12,
                          padding: 8,
                          borderRadius: 8,
                          background: "var(--admin-surface)",
                          border: "1px solid var(--admin-border)",
                        }}
                      >
                        <strong>{entry.status}</strong>
                        {entry.at ? ` · ${new Date(entry.at).toLocaleString("en-IN")}` : ""}
                        {entry.remarks ? (
                          <div style={{ marginTop: 4, color: "var(--admin-text-dim)" }}>
                            {entry.remarks}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {canDispatch && (
            <div className="admin-card" style={{ background: "var(--admin-surface-2)" }}>
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                  marginBottom: 16,
                }}
              >
                Management
              </h3>

              <div style={{ marginBottom: 16 }}>
                <label className="admin-label">Service Type</label>
                <select
                  className="admin-input admin-select"
                  value={serviceProperties.serviceType}
                  onChange={(e) => {
                    const val = e.target.value;
                    setServiceProperties({ ...serviceProperties, serviceType: val });
                    handleUpdateServiceProperties({ ...serviceProperties, serviceType: val });
                  }}
                  disabled={updating || booking.isBilled}
                >
                  <option value="REPAIR">REPAIR</option>
                  <option value="INSTALLATION">INSTALLATION</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="WARRANTY_CHECK">WARRANTY_CHECK</option>
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="admin-label">Payment Status</label>
                <select
                  className="admin-input admin-select"
                  value={serviceProperties.paymentStatus}
                  onChange={(e) => {
                    const val = e.target.value;
                    setServiceProperties({ ...serviceProperties, paymentStatus: val });
                    handleUpdateServiceProperties({ ...serviceProperties, paymentStatus: val });
                  }}
                  disabled={updating || booking.isBilled}
                >
                  <option value="UNPAID">PENDING</option>
                  {/* Paid is set only by recording a payment, so a receipt and earnings always exist. */}
                  <option value="PAID_CASH" disabled>
                    PAID (CASH)
                  </option>
                  <option value="PAID_ONLINE" disabled>
                    PAID (ONLINE)
                  </option>
                  <option value="WARRANTY_SERVICE">WARRANTY SERVICE</option>
                </select>
                {serviceProperties.paymentStatus === "UNPAID" &&
                  Number(booking.invoiceData?.totalAmount || 0) > 0 &&
                  (booking.technicianId?._id || booking.technicianId) && (
                    <a
                      href="#payment"
                      className="admin-btn admin-btn-primary"
                      style={{ marginTop: 8, width: "100%" }}
                    >
                      Record payment ({formatInr(Number(booking.invoiceData.totalAmount))})
                    </a>
                  )}
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="admin-label">Status</label>
                <select
                  className="admin-input admin-select"
                  value={booking.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  disabled={updating}
                >
                  {statusOptions(booking.status).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="admin-label">Assigned Technician</label>
                {currentIsFixxerStaff && (
                  <div style={{ fontSize: 13, marginBottom: 6 }}>
                    {currentTechnician?.name || "Fixxer technician"} · Fixxer
                  </div>
                )}
                <select
                  className="admin-input admin-select"
                  value={currentIsFixxerStaff ? "" : currentTechnicianId || ""}
                  onChange={(event) => handleAssignTechnician(event.target.value)}
                  disabled={updating || assignmentBlocked}
                >
                  <option value="">
                    {currentIsFixxerStaff ? "Unassign Fixxer technician" : "Unassigned"}
                  </option>
                  {partnerTechnicians.map((technician) => (
                    <option key={technician._id} value={technician._id}>
                      {technician.name}
                    </option>
                  ))}
                </select>
                {!assignmentBlocked && !currentIsFixxerStaff && !runningJob && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    style={{ marginTop: 8 }}
                    disabled={updating}
                    onClick={() => setSlotModal({ mode: "assign" })}
                  >
                    Schedule Fixxer
                  </button>
                )}
                {!assignmentBlocked && currentIsFixxerStaff && booking.status === "ASSIGNED" && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    style={{ marginTop: 8 }}
                    disabled={updating}
                    onClick={() =>
                      setSlotModal({
                        mode: "assign",
                        technicianId: currentTechnicianId,
                      })
                    }
                  >
                    Change technician
                  </button>
                )}
                {!booking.scheduledStart &&
                  isFixxerStaff(booking.technicianId) &&
                  ["ASSIGNED", "EN_ROUTE", "IN_PROGRESS"].includes(booking.status) && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginTop: 8,
                        fontSize: 13,
                      }}
                    >
                      <span className="admin-badge admin-badge-warning">No time set</span>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        disabled={updating || assignmentBlocked}
                        onClick={() => setSlotModal({ mode: "reschedule" })}
                      >
                        Set time
                      </button>
                    </div>
                  )}
                {booking.scheduledStart && booking.scheduledEnd && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginTop: 8,
                      fontSize: 13,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      schedule
                    </span>
                    <span>
                      {new Date(booking.scheduledStart).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                      {" · "}
                      {formatIstRange(booking.scheduledStart, booking.scheduledEnd)}
                    </span>
                    {["ASSIGNED", "EN_ROUTE", "IN_PROGRESS"].includes(booking.status) &&
                      isFixxerStaff(booking.technicianId) && (
                        <button
                          type="button"
                          className="admin-btn admin-btn-ghost admin-btn-sm"
                          disabled={updating || assignmentBlocked}
                          onClick={() => setSlotModal({ mode: "reschedule" })}
                        >
                          {booking.status === "ASSIGNED" ? "Edit schedule" : "Extend"}
                        </button>
                      )}
                  </div>
                )}
                {assignError && (
                  <p
                    role="alert"
                    style={{
                      marginTop: 8,
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "rgba(200, 16, 46, 0.12)",
                      border: "1px solid rgba(200, 16, 46, 0.35)",
                      color: "#ffb4c0",
                      fontSize: 13,
                      lineHeight: 1.45,
                    }}
                  >
                    {assignError}
                  </p>
                )}
              </div>

              {!booking.isBilled && (
                <div style={{ marginBottom: 16 }}>
                  <label className="admin-label">FIXXER CODE</label>
                  <input
                    className="admin-input"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={6}
                    placeholder="Code from the customer"
                    value={fixxerCode}
                    onChange={(e) => setFixxerCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    disabled={updating}
                  />
                </div>
              )}

              {isAdmin && !booking.isBilled && (
                <button
                  className="admin-btn admin-btn-primary w-full"
                  style={{
                    width: "100%",
                    justifyContent: "center",
                    height: 48,
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                  onClick={handleFinalizeInvoice}
                  disabled={updating || !booking.technicianId}
                >
                  Finalize Billing & Close
                </button>
              )}
              {booking.isBilled && (
                <div
                  style={{
                    background: "rgba(34, 197, 94, 0.1)",
                    color: "#16a34a",
                    padding: 12,
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    textAlign: "center",
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ verticalAlign: "middle", marginRight: 4, fontSize: 18 }}
                  >
                    verified
                  </span>
                  Service Billed & Completed
                </div>
              )}
            </div>
          )}

          {/* Interactive Bill Editor */}
          <div className="admin-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: "var(--admin-text-muted)",
                }}
              >
                Billing Breakdown
              </h3>
              {!booking.isBilled && (
                <button
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={handleSaveInvoiceManual}
                  disabled={updating || sheetReadOnly}
                >
                  {updating ? "Saving..." : "Save Bill"}
                </button>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 100px",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>
                  Base Service Charge
                </span>
                <input
                  type="number"
                  className="admin-input"
                  style={{ height: 32, padding: "4px 8px", textAlign: "right" }}
                  value={serviceFee}
                  onChange={(e) => setServiceFee(Number(e.target.value))}
                  disabled={sheetReadOnly}
                />
              </div>

              {additionalCharges.map((charge, idx) => (
                <div
                  key={charge._id || `charge-${idx}`}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(120px, 1fr) 90px 78px 120px 32px",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <input
                    className="admin-input"
                    style={{ height: 32, padding: "4px 8px" }}
                    value={charge.label}
                    onChange={(e) => {
                      const newCharges = [...additionalCharges];
                      newCharges[idx].label = e.target.value;
                      setAdditionalCharges(newCharges);
                    }}
                    disabled={sheetReadOnly}
                  />
                  <input
                    type="number"
                    className="admin-input"
                    style={{ height: 32, padding: "4px 8px", textAlign: "right" }}
                    value={charge.amount}
                    onChange={(e) => {
                      const newCharges = [...additionalCharges];
                      newCharges[idx].amount = Number(e.target.value);
                      setAdditionalCharges(newCharges);
                    }}
                    disabled={sheetReadOnly}
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    className="admin-input"
                    style={{ height: 32, padding: "4px 8px", textAlign: "right" }}
                    value={charge.taxPercent ?? ""}
                    placeholder="GST %"
                    aria-label="Additional charge GST rate"
                    onChange={(e) => {
                      const newCharges = [...additionalCharges];
                      newCharges[idx].taxPercent =
                        e.target.value === "" ? undefined : Number(e.target.value);
                      setAdditionalCharges(newCharges);
                    }}
                    disabled={sheetReadOnly}
                  />
                  <input
                    className="admin-input"
                    style={{ height: 32, padding: "4px 8px" }}
                    value={charge.sacCode || ""}
                    placeholder="Verified SAC"
                    aria-label="Additional charge SAC code"
                    onChange={(e) => {
                      const newCharges = [...additionalCharges];
                      newCharges[idx].sacCode = e.target.value.toUpperCase();
                      setAdditionalCharges(newCharges);
                    }}
                    disabled={sheetReadOnly}
                  />
                  {!sheetReadOnly && (
                    <button
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      style={{ padding: 0 }}
                      onClick={() =>
                        setAdditionalCharges(additionalCharges.filter((_, i) => i !== idx))
                      }
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  )}
                </div>
              ))}

              {!sheetReadOnly && (
                <button
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  style={{ fontSize: 11, alignSelf: "flex-start" }}
                  onClick={() =>
                    setAdditionalCharges([
                      ...additionalCharges,
                      { label: "New Charge", amount: 0, taxPercent: undefined, sacCode: "" },
                    ])
                  }
                >
                  + Add Other Charge
                </button>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--admin-text-muted)",
                    letterSpacing: 0.6,
                    textTransform: "uppercase",
                  }}
                >
                  Spare parts on the bill
                </div>
                {(booking.invoiceData?.spareParts || []).length === 0 ? (
                  <div style={{ fontSize: 13, color: "var(--admin-text-dim)" }}>
                    No parts on the bill.
                  </div>
                ) : (
                  (booking.invoiceData.spareParts as any[]).map((p, idx) => {
                    const qty = Number(p.quantity) || 1;
                    const line = p.warrantyCovered ? 0 : (Number(p.cost) || 0) * qty;
                    return (
                      <div
                        key={`${p.partName}-${p.serialNumber || idx}`}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 12,
                          fontSize: 13,
                        }}
                      >
                        <span>
                          {p.partName || "Spare part"}
                          <span style={{ color: "var(--admin-text-dim)" }}>
                            {" "}
                            · qty {qty}
                            {p.serialNumber ? ` · ${p.serialNumber}` : ""}
                          </span>
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          {p.warrantyCovered ? "Warranty ₹0" : `₹${line.toLocaleString("en-IN")}`}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  marginTop: 8,
                }}
              >
                <span>Spare Parts Total:</span>
                <span style={{ fontWeight: 600 }}>
                  ₹{(booking.invoiceData?.partsTotal || 0).toLocaleString("en-IN")}
                </span>
              </div>

              {(() => {
                const gst = readServiceInvoiceGst(booking.invoiceData);
                // Taxable value comes from the invoice snapshot: GST is extracted from the
                // GST-inclusive service price and added on top of spare parts.
                const taxable =
                  booking.invoiceData?.taxableValue != null
                    ? Number(booking.invoiceData.taxableValue)
                    : Number(serviceFee || 0) +
                      additionalCharges.reduce((sum, c) => sum + (Number(c.amount) || 0), 0) +
                      Number(booking.invoiceData?.partsTotal || 0);
                // Mixed bills (service + parts) have no bill-level priceMode.
                const taxTreatment =
                  booking.invoiceData?.priceMode === "EXCLUSIVE"
                    ? "added"
                    : booking.invoiceData?.priceMode === "INCLUSIVE"
                      ? "included"
                      : "included on service, added on parts";
                const grand =
                  booking.invoiceData?.totalAmount != null &&
                  Number(booking.invoiceData.taxAmount) > 0
                    ? Number(booking.invoiceData.totalAmount)
                    : gst && gst.taxAmount > 0
                      ? taxable + gst.taxAmount
                      : taxable;
                return (
                  <>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 13,
                        marginTop: 8,
                      }}
                    >
                      <span style={{ color: "var(--admin-text-dim)" }}>Taxable value</span>
                      <span style={{ fontWeight: 600 }}>{formatInr(taxable)}</span>
                    </div>
                    {gst && gst.taxAmount > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                          marginTop: 8,
                          fontSize: 13,
                        }}
                      >
                        {gst.sacCode && (
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--admin-text-dim)" }}>SAC</span>
                            <span style={{ fontWeight: 600 }}>{gst.sacCode}</span>
                          </div>
                        )}
                        {gst.supplyType === "INTER" ? (
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--admin-text-dim)" }}>
                              IGST{gst.taxPercent == null ? "" : ` ${gst.taxPercent}%`}
                            </span>
                            <span style={{ fontWeight: 600 }}>{formatInr(gst.igstAmount)}</span>
                          </div>
                        ) : gst.supplyType === "INTRA" ? (
                          <>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                              <span style={{ color: "var(--admin-text-dim)" }}>
                                CGST{gst.taxPercent == null ? "" : ` ${gst.taxPercent / 2}%`}
                              </span>
                              <span style={{ fontWeight: 600 }}>{formatInr(gst.cgstAmount)}</span>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                              <span style={{ color: "var(--admin-text-dim)" }}>
                                SGST{gst.taxPercent == null ? "" : ` ${gst.taxPercent / 2}%`}
                              </span>
                              <span style={{ fontWeight: 600 }}>{formatInr(gst.sgstAmount)}</span>
                            </div>
                          </>
                        ) : (
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              color: "#a16207",
                            }}
                          >
                            <span>GST {taxTreatment} · supply type pending</span>
                            <span style={{ fontWeight: 600 }}>{formatInr(gst.taxAmount)}</span>
                          </div>
                        )}
                      </div>
                    )}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontWeight: 800,
                        borderTop: "1px solid var(--admin-border)",
                        paddingTop: 12,
                        marginTop: 8,
                        fontSize: 15,
                      }}
                    >
                      <span>Grand Total:</span>
                      <span style={{ color: "var(--admin-primary)" }}>{formatInr(grand)}</span>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--admin-text-dim)" }}>
                      Service prices include GST. GST on spare parts is added on top.
                    </div>
                    {booking.invoiceData?.taxConfigurationComplete === false && (
                      <div style={{ fontSize: 11, color: "#a16207" }}>
                        GST rate, HSN/SAC, or place-of-supply configuration is pending for some
                        lines.
                      </div>
                    )}
                    {!!booking.invoiceData?.lineItems?.length && (
                      <div
                        style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}
                      >
                        {(booking.invoiceData.lineItems as any[]).map((line, index) => (
                          <div
                            key={`${line.description}-${index}`}
                            style={{
                              borderTop: "1px solid var(--admin-border)",
                              paddingTop: 6,
                              fontSize: 12,
                            }}
                          >
                            <div
                              style={{ display: "flex", justifyContent: "space-between", gap: 8 }}
                            >
                              <span>
                                {line.description} · Qty {line.quantity}
                              </span>
                              <strong>
                                {formatInr(Number(line.grossAmount ?? line.amount) || 0)}
                              </strong>
                            </div>
                            {line.taxableAmount == null ? (
                              <div style={{ color: "#a16207" }}>
                                GST details pending verified rate and HSN/SAC configuration.
                              </div>
                            ) : (
                              <div style={{ color: "var(--admin-text-dim)" }}>
                                Taxable {formatInr(Number(line.taxableAmount) || 0)}
                                {line.supplyType === "INTER" || Number(line.igstAmount) > 0
                                  ? ` · IGST ${formatInr(Number(line.igstAmount))} ${line.priceMode === "EXCLUSIVE" ? "added" : "included"}`
                                  : (line.supplyType === "INTRA" ||
                                        booking.invoiceData?.supplyType === "INTRA") &&
                                      Number(line.taxAmount) > 0
                                    ? ` · CGST ${formatInr(Number(line.cgstAmount))} + SGST ${formatInr(Number(line.sgstAmount))} ${line.priceMode === "EXCLUSIVE" ? "added" : "included"}`
                                    : Number(line.taxAmount) > 0
                                      ? ` · GST ${line.priceMode === "EXCLUSIVE" ? "added" : "included"} ${formatInr(Number(line.taxAmount))}; supply type pending`
                                      : " · GST 0.00"}
                              </div>
                            )}
                            {line.classificationCode ? (
                              <div style={{ color: "var(--admin-text-dim)" }}>
                                {line.classificationType || "HSN/SAC"} {line.classificationCode}
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}

              {booking.technicianSettlement && hasRole(user, "FINANCE") && (
                <div
                  style={{
                    marginTop: 16,
                    padding: 12,
                    background: "var(--admin-surface-2)",
                    border: "1px solid var(--admin-border)",
                    borderRadius: 8,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    fontSize: 13,
                    color: "var(--admin-text)",
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 11,
                      letterSpacing: 0.8,
                      textTransform: "uppercase",
                      color: "var(--admin-text-dim)",
                    }}
                  >
                    This collection — Fixxer vs technician
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ color: "var(--admin-text-dim)" }}>Customer billed</span>
                    <span style={{ fontWeight: 600 }}>
                      ₹
                      {booking.invoiceData?.totalAmount ??
                        booking.technicianSettlement.customerTotal ??
                        0}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      Service + other charges, before GST (to technician)
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      ₹{booking.technicianSettlement.labour || 0}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      GST inside service charges (to government)
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      ₹{booking.technicianSettlement.labourGst || 0}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      Inventory parts (10% commission)
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      ₹{booking.technicianSettlement.inventoryCommission}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      Inventory parts (90% to Fixxer)
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      ₹{booking.technicianSettlement.inventoryToFixxer}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      Outside parts (technician keeps sale)
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      ₹{booking.technicianSettlement.selfPartsTotal}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span style={{ color: "var(--admin-text-dim)" }}>
                      Outside-parts fee (₹100 × {booking.technicianSettlement.selfPartCount})
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      ₹{booking.technicianSettlement.selfPartFee}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      fontWeight: 700,
                      borderTop: "1px solid var(--admin-border)",
                      paddingTop: 8,
                      marginTop: 4,
                    }}
                  >
                    <span>Technician keeps</span>
                    <span style={{ color: "var(--admin-success)" }}>
                      ₹{booking.technicianSettlement.technicianNet}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      fontWeight: 700,
                    }}
                  >
                    <span>Fixxer share</span>
                    <span style={{ color: "var(--admin-accent)" }}>
                      ₹{booking.technicianSettlement.fixxerNet}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {visitModalVisible && (
        <ManageVisitsModal
          bookingId={id as string}
          technicianId={booking.technicianId?._id || booking.technicianId}
          technicians={technicians}
          token={token || ""}
          onClose={() => {
            setVisitModalVisible(false);
            fetchBookingInfo();
          }}
          onAssigned={() => {
            void fetchBookingInfo({ silent: true });
          }}
        />
      )}

      {addPartModalVisible && (
        <AddPartModal
          bookingId={id as string}
          technicianId={booking.technicianId?._id || booking.technicianId}
          token={token || ""}
          originalParts={booking.originalParts || []}
          onAdded={() => fetchBookingInfo()}
          onClose={() => setAddPartModalVisible(false)}
        />
      )}
      {slotModal && (
        <StaffSlotModal
          token={token}
          booking={booking}
          technicians={technicians}
          mode={slotModal.mode}
          initialTechnicianId={slotModal.technicianId}
          onClose={() => setSlotModal(null)}
          onDone={() => {
            setSlotModal(null);
            void fetchBookingInfo({ silent: true });
            fetchTechnicians();
          }}
        />
      )}
    </div>
  );
}
