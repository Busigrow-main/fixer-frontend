import { afterEach, describe, expect, it, vi } from "vitest";
import {
  approveSettlement,
  addSettlementAdjustment,
  cancelSettlement,
  getSettlement,
  listAdminTechnicians,
  listSettlements,
  markSettlementPayable,
  prepareSettlements,
  reconcileSettlement,
  recordSettlementPayment,
  rejectSettlement,
} from "./admin-settlements-api";
import { getSettlementActions } from "./settlement-actions";
import type { TechnicianSettlement } from "@/app/types/settlement";

describe("admin settlement API", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses the backend routes, bearer token, and exact request bodies", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await listSettlements("admin-jwt");
    await getSettlement("admin-jwt", "settlement/1");
    await prepareSettlements("admin-jwt", { settlementDate: "2026-11-10" });
    await approveSettlement("admin-jwt", "s1");
    await markSettlementPayable("admin-jwt", "s1", { notes: "Reviewed" });
    await addSettlementAdjustment("admin-jwt", "s1", {
      amount: -12.5,
      reason: "Correction",
      idempotencyKey: "8a47277d-61d0-42b0-aab9-7252ecf9db27",
    });
    await rejectSettlement("admin-jwt", "s1", { reason: "Duplicate batch" });
    await recordSettlementPayment("admin-jwt", "s1", {
      paymentReference: "TX-101",
      paymentMethod: "BANK_TRANSFER",
      successful: false,
      failureReason: "Bank rejected transfer",
    });
    await reconcileSettlement("admin-jwt", "s1", { status: "DISPUTED", notes: "Amount mismatch" });
    await cancelSettlement("admin-jwt", "s1", { reason: "Payment withdrawn" });
    await listAdminTechnicians("admin-jwt");

    const calls = fetchMock.mock.calls as Array<[string, RequestInit]>;
    expect(calls.map(([url]) => url)).toEqual([
      expect.stringMatching(/\/v1\/admin\/settlements$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/settlement%2F1$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/prepare$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/s1\/approve$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/s1\/payable$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/s1\/adjustments$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/s1\/reject$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/s1\/payment$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/s1\/reconcile$/),
      expect.stringMatching(/\/v1\/admin\/settlements\/s1\/cancel$/),
      expect.stringMatching(/\/api\/v1\/admin\/staff\/technicians$/),
    ]);
    for (const [, init] of calls) {
      expect(new Headers(init.headers).get("Authorization")).toBe("Bearer admin-jwt");
    }
    expect(JSON.parse(String(calls[2][1].body))).toEqual({ settlementDate: "2026-11-10" });
    expect(calls[3][1].body).toBeUndefined();
    expect(JSON.parse(String(calls[4][1].body))).toEqual({ notes: "Reviewed" });
    expect(JSON.parse(String(calls[5][1].body))).toEqual({
      amount: -12.5,
      reason: "Correction",
      idempotencyKey: "8a47277d-61d0-42b0-aab9-7252ecf9db27",
    });
    expect(JSON.parse(String(calls[6][1].body))).toEqual({ reason: "Duplicate batch" });
    expect(JSON.parse(String(calls[7][1].body))).toEqual({
      paymentReference: "TX-101",
      paymentMethod: "BANK_TRANSFER",
      successful: false,
      failureReason: "Bank rejected transfer",
    });
    expect(JSON.parse(String(calls[8][1].body))).toEqual({
      status: "DISPUTED",
      notes: "Amount mismatch",
    });
    expect(JSON.parse(String(calls[9][1].body))).toEqual({ reason: "Payment withdrawn" });
  });

  it("exposes only state-valid actions, including the paid-reference reconciliation rule", () => {
    const base = { _id: "s1", auditTrail: [] } as unknown as TechnicianSettlement;
    expect(getSettlementActions({ ...base, status: "PREPARED" })).toEqual([
      "approve",
      "reject",
      "cancel",
    ]);
    expect(getSettlementActions({ ...base, status: "APPROVED" })).toEqual([
      "payable",
      "adjustment",
      "cancel",
    ]);
    expect(getSettlementActions({ ...base, status: "PAYABLE" })).toEqual([
      "payment",
      "adjustment",
      "cancel",
    ]);
    expect(getSettlementActions({ ...base, status: "PAID", paymentReference: "TX-1" })).toEqual([
      "reconcile",
    ]);
    expect(
      getSettlementActions({ ...base, status: "RECONCILED", paymentReference: "TX-1" }),
    ).toEqual(["reconcile"]);
    expect(getSettlementActions({ ...base, status: "PAID", paymentReference: " " })).toEqual([]);
    expect(getSettlementActions({ ...base, status: "PREPARATION_FAILED" })).toEqual([]);
  });
});
