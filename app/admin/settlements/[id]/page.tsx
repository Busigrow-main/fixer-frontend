"use client";

import Link from "next/link";
import type { FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { fromPaise, when } from "@/app/lib/erp";
import { Badge, DataTable } from "@/app/admin/components/erp-ui";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";
import {
  addSettlementAdjustment,
  approveSettlement,
  cancelSettlement,
  getSettlement,
  listAdminTechnicians,
  markSettlementPayable,
  reconcileSettlement,
  recordSettlementPayment,
  rejectSettlement,
} from "@/app/lib/admin-settlements-api";
import { getSettlementActions, type SettlementAction } from "@/app/lib/settlement-actions";
import type {
  ReconcileSettlementRequest,
  RecordSettlementPaymentRequest,
  AddSettlementAdjustmentRequest,
  MarkSettlementPayableRequest,
  TechnicianSettlement,
} from "@/app/types/settlement";
import {
  formatSettlementAmount,
  formatSettlementDate,
  settlementBadgeClass,
  settlementLabel,
  technicianNameOf,
} from "../settlement-ui";

type DraftAction = Extract<
  SettlementAction,
  "reject" | "cancel" | "payment" | "reconcile" | "adjustment"
>;
type Confirmation =
  | { action: "approve" }
  | { action: "payable"; body: MarkSettlementPayableRequest }
  | { action: "reject" | "cancel"; body: { reason: string } }
  | { action: "payment"; body: RecordSettlementPaymentRequest }
  | { action: "adjustment"; body: AddSettlementAdjustmentRequest }
  | { action: "reconcile"; body: ReconcileSettlementRequest };

function createAdjustmentIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  const bytes = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function confirmationDetailsFor(confirmation: Confirmation) {
  switch (confirmation.action) {
    case "approve":
      return {
        title: "Approve settlement?",
        description:
          "This moves the prepared settlement to APPROVED and enables payment recording.",
        label: "Approve",
        destructive: false,
      };
    case "payable":
      return {
        title: "Mark settlement payable?",
        description: "The approved amount is ready for a manual payment attempt.",
        label: "Mark payable",
        destructive: false,
      };
    case "reject":
      return {
        title: "Reject settlement?",
        description: `Reason: ${confirmation.body.reason}`,
        label: "Reject settlement",
        destructive: true,
      };
    case "cancel":
      return {
        title: "Cancel settlement?",
        description: `Reason: ${confirmation.body.reason}`,
        label: "Cancel settlement",
        destructive: true,
      };
    case "payment":
      return {
        title: confirmation.body.successful
          ? "Confirm successful payment?"
          : "Record failed payment?",
        description: confirmation.body.successful
          ? `Payment reference ${confirmation.body.paymentReference} will mark this settlement PAID.`
          : "The failed attempt will be recorded. The settlement remains PAYABLE and can be retried.",
        label: "Record payment",
        destructive: !confirmation.body.successful,
      };
    case "adjustment":
      return {
        title: "Add settlement adjustment?",
        description: `${confirmation.body.amount >= 0 ? "Add" : "Deduct"} ${confirmation.body.amount} from the payable amount. This append-only record will include your reason.`,
        label: "Add adjustment",
        destructive: confirmation.body.amount < 0,
      };
    case "reconcile":
      return {
        title: "Update reconciliation?",
        description: `This records reconciliation status as ${settlementLabel(confirmation.body.status)}.`,
        label: "Save reconciliation",
        destructive: confirmation.body.status === "DISPUTED",
      };
  }
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The action could not be completed. Please try again.";
}

function actionTitle(action: DraftAction): string {
  return {
    reject: "Reject settlement",
    cancel: "Cancel settlement",
    payment: "Record payment result",
    reconcile: "Update reconciliation",
    adjustment: "Add adjustment",
  }[action];
}

export default function AdminSettlementDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { token } = useAuth();
  const [settlement, setSettlement] = useState<TechnicianSettlement | null>(null);
  const [technicianNames, setTechnicianNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draftAction, setDraftAction] = useState<DraftAction | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [reason, setReason] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [paymentSuccessful, setPaymentSuccessful] = useState(true);
  const [failureReason, setFailureReason] = useState("");
  const [reconciliationStatus, setReconciliationStatus] =
    useState<ReconcileSettlementRequest["status"]>("MATCHED");
  const [reconciliationNotes, setReconciliationNotes] = useState("");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [draftError, setDraftError] = useState("");

  const refreshSettlement = useCallback(async () => {
    if (!token || !id) return;
    setError("");
    try {
      setSettlement(await getSettlement(token, id));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setSettlement(null);
    }
  }, [token, id]);

  useEffect(() => {
    if (!token || !id) return;
    let active = true;
    getSettlement(token, id)
      .then((row) => {
        if (active) setSettlement(row);
      })
      .catch((loadError) => {
        if (active) {
          setError(getErrorMessage(loadError));
          setSettlement(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    listAdminTechnicians(token)
      .then((rows) => {
        if (active)
          setTechnicianNames(
            Object.fromEntries(rows.map((technician) => [technician._id, technician.name])),
          );
      })
      .catch(() => {
        if (active) setTechnicianNames({});
      });
    return () => {
      active = false;
    };
  }, [id, token]);

  const actions = useMemo(() => (settlement ? getSettlementActions(settlement) : []), [settlement]);

  const openDraft = (action: DraftAction) => {
    setDraftError("");
    setReason("");
    setPaymentReference("");
    setPaymentMethod("BANK_TRANSFER");
    setPaymentSuccessful(true);
    setFailureReason("");
    setReconciliationStatus("MATCHED");
    setReconciliationNotes("");
    setAdjustmentAmount("");
    setDraftAction(action);
  };

  const submitDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draftAction) return;
    setDraftError("");

    if ((draftAction === "reject" || draftAction === "cancel") && !reason.trim()) {
      setDraftError("A reason is required.");
      return;
    }
    if (draftAction === "payment" && paymentSuccessful && !paymentReference.trim()) {
      setDraftError("A payment reference is required.");
      return;
    }
    if (draftAction === "payment" && !paymentSuccessful && !failureReason.trim()) {
      setDraftError("A failure reason is required.");
      return;
    }
    if (
      draftAction === "adjustment" &&
      (!Number.isFinite(Number(adjustmentAmount)) ||
        Number(adjustmentAmount) === 0 ||
        !reason.trim())
    ) {
      setDraftError("Enter a non-zero amount and a reason.");
      return;
    }

    let nextConfirmation: Confirmation;
    if (draftAction === "reject" || draftAction === "cancel") {
      nextConfirmation = { action: draftAction, body: { reason: reason.trim() } };
    } else if (draftAction === "payment") {
      nextConfirmation = {
        action: "payment",
        body: {
          ...(paymentSuccessful ? { paymentReference: paymentReference.trim() } : {}),
          ...(paymentMethod.trim() ? { paymentMethod: paymentMethod.trim() } : {}),
          successful: paymentSuccessful,
          ...(!paymentSuccessful && failureReason.trim()
            ? { failureReason: failureReason.trim() }
            : {}),
        },
      };
    } else if (draftAction === "adjustment") {
      nextConfirmation = {
        action: "adjustment",
        body: {
          amount: Number(adjustmentAmount),
          reason: reason.trim(),
          idempotencyKey: createAdjustmentIdempotencyKey(),
        },
      };
    } else {
      nextConfirmation = {
        action: "reconcile",
        body: {
          status: reconciliationStatus,
          ...(reconciliationNotes.trim() ? { notes: reconciliationNotes.trim() } : {}),
        },
      };
    }
    setDraftAction(null);
    setConfirmation(nextConfirmation);
  };

  const confirmAction = async () => {
    if (!token || !id || !confirmation) return;
    setBusy(true);
    setError("");
    try {
      switch (confirmation.action) {
        case "approve":
          await approveSettlement(token, id);
          break;
        case "payable":
          await markSettlementPayable(token, id, confirmation.body);
          break;
        case "adjustment":
          await addSettlementAdjustment(token, id, confirmation.body);
          break;
        case "reject":
          await rejectSettlement(token, id, confirmation.body);
          break;
        case "cancel":
          await cancelSettlement(token, id, confirmation.body);
          break;
        case "payment":
          await recordSettlementPayment(token, id, confirmation.body);
          break;
        case "reconcile":
          await reconcileSettlement(token, id, confirmation.body);
          break;
      }
      setConfirmation(null);
      setNotice("Settlement updated successfully.");
      await refreshSettlement();
    } catch (actionError) {
      setError(getErrorMessage(actionError));
      setConfirmation(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmationDetails = confirmation ? confirmationDetailsFor(confirmation) : null;

  if (loading)
    return (
      <div className="admin-empty">
        <div className="admin-spinner" style={{ margin: "0 auto" }} />
        <p>Loading settlement…</p>
      </div>
    );
  if (!settlement) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: "0 8px" }}>
        <Link
          href="/admin/settlements"
          className="admin-btn admin-btn-secondary admin-btn-sm"
          style={{ alignSelf: "flex-start" }}
        >
          ← Settlements
        </Link>
        <div
          role="alert"
          className="admin-card"
          style={{ padding: 18, color: "var(--admin-error)" }}
        >
          {error || "Settlement not found."}
        </div>
        <button
          className="admin-btn admin-btn-secondary admin-btn-sm"
          onClick={() => void refreshSettlement()}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 20,
        padding: "0 8px",
        maxWidth: 1200,
      }}
    >
      <Link
        href="/admin/settlements"
        className="admin-btn admin-btn-secondary admin-btn-sm"
        style={{ alignSelf: "flex-start" }}
      >
        ← All settlements
      </Link>
      {error && (
        <div
          role="alert"
          className="admin-card"
          style={{ padding: 14, color: "var(--admin-error)" }}
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="admin-card"
          style={{ padding: 14, color: "var(--admin-success)" }}
        >
          {notice}
        </div>
      )}

      <section className="admin-card" style={{ padding: 20 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h2 style={{ fontSize: 23, fontWeight: 800 }}>Settlement details</h2>
              <span className={`admin-badge ${settlementBadgeClass(settlement.status)}`}>
                {settlementLabel(settlement.status)}
              </span>
            </div>
            <p style={{ color: "var(--admin-text-dim)", marginTop: 6 }}>
              {technicianNameOf(settlement, technicianNames)} · {settlement.settlementDate}
            </p>
            <small style={{ color: "var(--admin-text-muted)" }}>
              Settlement ID: {settlement._id}
            </small>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {actions.includes("approve") && (
              <button
                className="admin-btn admin-btn-primary admin-btn-sm"
                onClick={() => setConfirmation({ action: "approve" })}
              >
                Approve
              </button>
            )}
            {actions.includes("payable") && (
              <button
                className="admin-btn admin-btn-primary admin-btn-sm"
                onClick={() => setConfirmation({ action: "payable", body: {} })}
              >
                Mark payable
              </button>
            )}
            {actions.includes("adjustment") && (
              <button
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={() => openDraft("adjustment")}
              >
                Add adjustment
              </button>
            )}
            {actions.includes("reject") && (
              <button
                className="admin-btn admin-btn-danger admin-btn-sm"
                onClick={() => openDraft("reject")}
              >
                Reject
              </button>
            )}
            {actions.includes("payment") && (
              <button
                className="admin-btn admin-btn-primary admin-btn-sm"
                onClick={() => openDraft("payment")}
              >
                Record payment
              </button>
            )}
            {actions.includes("reconcile") && (
              <button
                className="admin-btn admin-btn-secondary admin-btn-sm"
                onClick={() => openDraft("reconcile")}
              >
                Reconcile
              </button>
            )}
            {actions.includes("cancel") && (
              <button
                className="admin-btn admin-btn-danger admin-btn-sm"
                onClick={() => openDraft("cancel")}
              >
                Cancel settlement
              </button>
            )}
          </div>
        </div>

        {settlement.status === "PREPARATION_FAILED" && settlement.preparationFailureReason && (
          <div style={{ marginTop: 16, color: "var(--admin-error)" }}>
            <strong>Preparation failed:</strong> {settlement.preparationFailureReason}
          </div>
        )}
        {settlement.rejectionReason && (
          <p style={{ marginTop: 12, color: "var(--admin-error)" }}>
            <strong>Rejection reason:</strong> {settlement.rejectionReason}
          </p>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 14,
            marginTop: 22,
          }}
        >
          <Metric label="Settlement period" value={settlement.settlementDate} />
          <Metric label="Cutoff" value={formatSettlementDate(settlement.cutoffAt)} />
          <Metric
            label="Total earnings"
            value={formatSettlementAmount(settlement.totalEarnings, settlement.currency)}
          />
          <Metric
            label="Adjustments"
            value={formatSettlementAmount(settlement.adjustments, settlement.currency)}
          />
          <Metric
            label="Net payable"
            value={formatSettlementAmount(settlement.netPayable, settlement.currency)}
            strong
          />
        </div>
        {settlement.adjustmentEntries?.length ? (
          <div style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 750, marginBottom: 10 }}>
              Append-only adjustments
            </h3>
            <div style={{ display: "grid", gap: 8 }}>
              {settlement.adjustmentEntries.map((entry) => (
                <div
                  className="admin-card"
                  key={entry._id || `${entry.performedAt}-${entry.amount}`}
                  style={{
                    padding: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <strong>{formatSettlementAmount(entry.amount, settlement.currency)}</strong>
                    <div style={{ color: "var(--admin-text-dim)", fontSize: 13, marginTop: 3 }}>
                      {entry.reason}
                    </div>
                  </div>
                  <small style={{ color: "var(--admin-text-muted)" }}>
                    {formatSettlementDate(entry.performedAt)} · {String(entry.performedBy)}
                  </small>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 16,
        }}
      >
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ fontSize: 16, fontWeight: 750, marginBottom: 14 }}>Payment</h3>
          <InfoRow label="Status">
            <span className={`admin-badge ${settlementBadgeClass(settlement.paymentStatus)}`}>
              {settlementLabel(settlement.paymentStatus)}
            </span>
          </InfoRow>
          <InfoRow label="Reference">{settlement.paymentReference || "—"}</InfoRow>
          <InfoRow label="Method">{settlement.paymentMethod || "—"}</InfoRow>
          <InfoRow label="Initiated">{formatSettlementDate(settlement.paymentInitiatedAt)}</InfoRow>
          <InfoRow label="Paid at">{formatSettlementDate(settlement.paidAt)}</InfoRow>
          {settlement.paymentFailureReason && (
            <InfoRow label="Failure reason">{settlement.paymentFailureReason}</InfoRow>
          )}
        </div>
        <div className="admin-card" style={{ padding: 18 }}>
          <h3 style={{ fontSize: 16, fontWeight: 750, marginBottom: 14 }}>Reconciliation</h3>
          <InfoRow label="Status">
            <span
              className={`admin-badge ${settlementBadgeClass(settlement.reconciliationStatus)}`}
            >
              {settlementLabel(settlement.reconciliationStatus)}
            </span>
          </InfoRow>
          <InfoRow label="Reconciled at">{formatSettlementDate(settlement.reconciledAt)}</InfoRow>
          <InfoRow label="Reconciled by">{settlement.reconciledBy || "—"}</InfoRow>
          <InfoRow label="Notes">{settlement.reconciliationNotes || "—"}</InfoRow>
        </div>
      </section>

      <DataTable
        title="Payment attempts"
        empty="Nobody has tried to pay this yet."
        head={["When", "Amount", "Result", "Reference or reason", "Bank statement"]}
        rows={(settlement.payoutAttempts ?? []).map((attempt) => ({
          key: attempt._id,
          cells: [
            when(attempt.createdAt),
            fromPaise(attempt.amount),
            <Badge key="status" code={attempt.status} />,
            attempt.providerRef || attempt.failureReason || "—",
            attempt.bankLineId ? (
              "Matched"
            ) : attempt.status === "SUCCESS" ? (
              <Link key="bank" href="/admin/money">
                Match it to the bank statement
              </Link>
            ) : (
              "—"
            ),
          ],
        }))}
      />

      <section>
        <div style={{ marginBottom: 10 }}>
          <h3 style={{ fontSize: 17, fontWeight: 750 }}>
            Earning items ({settlement.items?.length || 0})
          </h3>
          <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 3 }}>
            Ledger entries included in this settlement snapshot.
          </p>
        </div>
        {!settlement.items?.length ? (
          <div className="admin-empty">
            <p>No earning items were returned for this settlement.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Earned</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Booking</th>
                  <th>Payment method</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {settlement.items.map((item) => (
                  <tr key={item._id || item.earningId}>
                    <td>{formatSettlementDate(item.earnedAt)}</td>
                    <td>{settlementLabel(item.earningType)}</td>
                    <td>{item.description || "—"}</td>
                    <td>{item.bookingId || "—"}</td>
                    <td>{item.customerPaymentMethod || "—"}</td>
                    <td style={{ fontWeight: 700 }}>
                      {formatSettlementAmount(item.amount, settlement.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <div style={{ marginBottom: 10 }}>
          <h3 style={{ fontSize: 17, fontWeight: 750 }}>Activity history</h3>
          <p style={{ fontSize: 13, color: "var(--admin-text-dim)", marginTop: 3 }}>
            Audit entries recorded by the settlement service.
          </p>
        </div>
        {!settlement.auditTrail?.length ? (
          <div className="admin-empty">
            <p>No audit entries were returned.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[...settlement.auditTrail]
              .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime())
              .map((entry, index) => (
                <div
                  className="admin-card"
                  key={`${entry.action}-${entry.performedAt}-${index}`}
                  style={{ padding: 14 }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <strong>{settlementLabel(entry.action)}</strong>
                    <span style={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                      {formatSettlementDate(entry.performedAt)}
                    </span>
                  </div>
                  <div style={{ color: "var(--admin-text-dim)", fontSize: 13, marginTop: 5 }}>
                    {entry.performedBy ? `By ${entry.performedBy}` : "System action"}
                    {entry.reason ? ` · ${entry.reason}` : ""}
                  </div>
                  {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        fontSize: 11,
                        color: "var(--admin-text-muted)",
                        marginTop: 7,
                      }}
                    >
                      {JSON.stringify(entry.metadata, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
          </div>
        )}
      </section>

      <DraftDialog
        action={draftAction}
        busy={busy}
        draftError={draftError}
        reason={reason}
        setReason={setReason}
        paymentReference={paymentReference}
        setPaymentReference={setPaymentReference}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        paymentSuccessful={paymentSuccessful}
        setPaymentSuccessful={setPaymentSuccessful}
        failureReason={failureReason}
        setFailureReason={setFailureReason}
        adjustmentAmount={adjustmentAmount}
        setAdjustmentAmount={setAdjustmentAmount}
        reconciliationStatus={reconciliationStatus}
        setReconciliationStatus={setReconciliationStatus}
        reconciliationNotes={reconciliationNotes}
        setReconciliationNotes={setReconciliationNotes}
        onCancel={() => setDraftAction(null)}
        onSubmit={submitDraft}
      />

      {confirmationDetails && (
        <ConfirmActionDialog
          open
          title={confirmationDetails.title}
          description={confirmationDetails.description}
          confirmLabel={confirmationDetails.label}
          destructive={confirmationDetails.destructive}
          busy={busy}
          onCancel={() => !busy && setConfirmation(null)}
          onConfirm={() => void confirmAction()}
        />
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div style={{ background: "var(--admin-surface-2)", borderRadius: 12, padding: 14 }}>
      <div
        style={{
          fontSize: 11,
          color: "var(--admin-text-muted)",
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: strong ? 20 : 16, fontWeight: strong ? 800 : 650, marginTop: 6 }}>
        {value}
      </div>
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(110px, 0.8fr) minmax(0, 1.2fr)",
        gap: 12,
        padding: "9px 0",
        borderBottom: "1px solid var(--admin-border)",
        fontSize: 13,
      }}
    >
      <span style={{ color: "var(--admin-text-muted)" }}>{label}</span>
      <span style={{ color: "var(--admin-text)", overflowWrap: "anywhere" }}>{children}</span>
    </div>
  );
}

type DraftDialogProps = {
  action: DraftAction | null;
  busy: boolean;
  draftError: string;
  reason: string;
  setReason: (value: string) => void;
  paymentReference: string;
  setPaymentReference: (value: string) => void;
  paymentMethod: string;
  setPaymentMethod: (value: string) => void;
  paymentSuccessful: boolean;
  setPaymentSuccessful: (value: boolean) => void;
  failureReason: string;
  setFailureReason: (value: string) => void;
  adjustmentAmount: string;
  setAdjustmentAmount: (value: string) => void;
  reconciliationStatus: ReconcileSettlementRequest["status"];
  setReconciliationStatus: (value: ReconcileSettlementRequest["status"]) => void;
  reconciliationNotes: string;
  setReconciliationNotes: (value: string) => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

function DraftDialog(props: DraftDialogProps) {
  const { action } = props;
  return (
    <Dialog open={!!action} onOpenChange={(open) => !open && !props.busy && props.onCancel()}>
      <DialogContent className="gap-0 rounded-2xl border-zinc-200 p-0 sm:max-w-lg">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>{action ? actionTitle(action) : "Settlement action"}</DialogTitle>
          <DialogDescription>
            {action === "payment"
              ? "Record a manually verified payment result. A reference is required on success and a reason is required on failure."
              : action === "reconcile"
                ? "Reconciliation is available only after payment has been marked successful."
                : action === "adjustment"
                  ? "Adjustments are append-only and may be added after approval but before payment."
                  : action === "cancel"
                    ? "The backend requires a reason to cancel this settlement."
                    : "The backend requires a reason to reject this settlement."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={props.onSubmit}>
          <div
            className="admin-modal-body"
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            {(action === "reject" || action === "cancel" || action === "adjustment") && (
              <label>
                <span className="admin-label">
                  {action === "adjustment" ? "Adjustment reason" : "Reason"}{" "}
                  <span aria-hidden="true">*</span>
                </span>
                <textarea
                  className="admin-input"
                  rows={3}
                  required
                  value={props.reason}
                  onChange={(event) => props.setReason(event.target.value)}
                />
              </label>
            )}
            {action === "adjustment" && (
              <label>
                <span className="admin-label">
                  Signed amount (INR) <span aria-hidden="true">*</span>
                </span>
                <input
                  className="admin-input"
                  type="number"
                  step="0.01"
                  required
                  value={props.adjustmentAmount}
                  onChange={(event) => props.setAdjustmentAmount(event.target.value)}
                  placeholder="Positive adds; negative deducts"
                />
              </label>
            )}
            {action === "payment" && (
              <>
                {props.paymentSuccessful && (
                  <label>
                    <span className="admin-label">
                      Payment reference <span aria-hidden="true">*</span>
                    </span>
                    <input
                      className="admin-input"
                      required
                      value={props.paymentReference}
                      onChange={(event) => props.setPaymentReference(event.target.value)}
                    />
                  </label>
                )}
                <label>
                  <span className="admin-label">Payment method</span>
                  <input
                    className="admin-input"
                    value={props.paymentMethod}
                    onChange={(event) => props.setPaymentMethod(event.target.value)}
                    placeholder="BANK_TRANSFER"
                  />
                </label>
                <label>
                  <span className="admin-label">Result</span>
                  <select
                    className="admin-input"
                    value={props.paymentSuccessful ? "SUCCESS" : "FAILED"}
                    onChange={(event) =>
                      props.setPaymentSuccessful(event.target.value === "SUCCESS")
                    }
                  >
                    <option value="SUCCESS">Successful</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </label>
                {!props.paymentSuccessful && (
                  <label>
                    <span className="admin-label">
                      Failure reason <span aria-hidden="true">*</span>
                    </span>
                    <textarea
                      className="admin-input"
                      rows={2}
                      required
                      value={props.failureReason}
                      onChange={(event) => props.setFailureReason(event.target.value)}
                    />
                  </label>
                )}
              </>
            )}
            {action === "reconcile" && (
              <>
                <label>
                  <span className="admin-label">Reconciliation status</span>
                  <select
                    className="admin-input"
                    value={props.reconciliationStatus}
                    onChange={(event) =>
                      props.setReconciliationStatus(
                        event.target.value as ReconcileSettlementRequest["status"],
                      )
                    }
                  >
                    <option value="PENDING">Pending</option>
                    <option value="MATCHED">Matched (needs a bank statement match)</option>
                    <option value="DISPUTED">Disputed</option>
                  </select>
                </label>
                <label>
                  <span className="admin-label">Notes</span>
                  <textarea
                    className="admin-input"
                    rows={3}
                    value={props.reconciliationNotes}
                    onChange={(event) => props.setReconciliationNotes(event.target.value)}
                  />
                </label>
              </>
            )}
            {props.draftError && (
              <p role="alert" style={{ color: "var(--admin-error)", fontSize: 13 }}>
                {props.draftError}
              </p>
            )}
          </div>
          <DialogFooter className="p-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={props.onCancel}
              disabled={props.busy}
            >
              Back
            </button>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={props.busy}>
              Continue
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
