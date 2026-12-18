import { afterEach, describe, expect, it, vi } from "vitest";
import {
  approveAdminPartRequest,
  cancelAdminPartRequest,
  consumeAdminPartRequest,
  denyAdminPartRequest,
  handoverAdminPartRequest,
  issueAdminPartRequest,
  listAdminPartQuarantine,
  listAdminPartRequests,
  returnAdminPartRequest,
} from "./admin-part-requests-api";

describe("admin technician part request API", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses the admin queue route, supported filters, auth, and exact action bodies", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(async () =>
        Response.json({ data: [], total: 0, page: 1, limit: 20, totalPages: 0 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await listAdminPartRequests("admin-token", { status: "PENDING", page: 2, limit: 10 });
    await approveAdminPartRequest("admin-token", "request-1");
    await denyAdminPartRequest("admin-token", "request-2", "No matching stock");
    await cancelAdminPartRequest("admin-token", "request-3", "Job cancelled");
    await issueAdminPartRequest("admin-token", "request-4", {
      quantity: 2,
      idempotencyKey: "issue-key",
    });
    await consumeAdminPartRequest("admin-token", "request-5", {
      quantity: 1,
      idempotencyKey: "consume-key",
      serialNumber: "SN-1",
    });
    await returnAdminPartRequest("admin-token", "request-6", {
      quantity: 1,
      idempotencyKey: "return-key",
      condition: "DEFECTIVE",
      reason: "Cracked",
    });
    await handoverAdminPartRequest("admin-token", "request-7", {
      quantity: 2,
      idempotencyKey: "handover-key",
      rev: 0,
    });
    await listAdminPartQuarantine("admin-token", { page: 1, limit: 10 });

    const calls = fetchMock.mock.calls as Array<[string, RequestInit]>;
    expect(calls[0][0]).toMatch(
      /\/api\/v1\/admin\/part-requests\?page=2&limit=10&status=PENDING$/,
    );
    expect(calls[1][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-1\/approve$/);
    expect(calls[2][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-2\/deny$/);
    expect(JSON.parse(String(calls[2][1].body))).toEqual({ reason: "No matching stock" });
    expect(calls[3][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-3\/cancel$/);
    expect(JSON.parse(String(calls[3][1].body))).toEqual({ reason: "Job cancelled" });
    expect(calls[4][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-4\/issue$/);
    expect(JSON.parse(String(calls[4][1].body))).toEqual({
      quantity: 2,
      idempotencyKey: "issue-key",
    });
    expect(calls[5][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-5\/consume$/);
    expect(JSON.parse(String(calls[5][1].body))).toEqual({
      quantity: 1,
      idempotencyKey: "consume-key",
      serialNumber: "SN-1",
    });
    expect(calls[6][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-6\/returns$/);
    expect(JSON.parse(String(calls[6][1].body))).toEqual({
      quantity: 1,
      idempotencyKey: "return-key",
      condition: "DEFECTIVE",
      reason: "Cracked",
    });
    expect(calls[7][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-7\/handover$/);
    expect(calls[7][1].method).toBe("PUT");
    expect(JSON.parse(String(calls[7][1].body))).toEqual({
      quantity: 2,
      idempotencyKey: "handover-key",
      rev: 0,
    });
    expect(calls[8][0]).toMatch(/\/api\/v1\/admin\/part-requests\/quarantine\?page=1&limit=10$/);
    for (const [, init] of calls)
      expect(new Headers(init.headers).get("Authorization")).toBe("Bearer admin-token");
  });
});
