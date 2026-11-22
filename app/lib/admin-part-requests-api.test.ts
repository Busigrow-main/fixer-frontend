import { afterEach, describe, expect, it, vi } from "vitest";
import { approveAdminPartRequest, cancelAdminPartRequest, denyAdminPartRequest, listAdminPartRequests } from "./admin-part-requests-api";

describe("admin technician part request API", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses the admin queue route, supported filters, auth, and exact action bodies", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ data: [], total: 0, page: 1, limit: 20, totalPages: 0 }));
    vi.stubGlobal("fetch", fetchMock);
    await listAdminPartRequests("admin-token", { status: "PENDING", page: 2, limit: 10 });
    await approveAdminPartRequest("admin-token", "request-1");
    await denyAdminPartRequest("admin-token", "request-2", "No matching stock");
    await cancelAdminPartRequest("admin-token", "request-3", "Job cancelled");

    const calls = fetchMock.mock.calls as Array<[string, RequestInit]>;
    expect(calls[0][0]).toMatch(/\/api\/v1\/admin\/part-requests\?page=2&limit=10&status=PENDING$/);
    expect(calls[1][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-1\/approve$/);
    expect(calls[2][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-2\/deny$/);
    expect(JSON.parse(String(calls[2][1].body))).toEqual({ reason: "No matching stock" });
    expect(calls[3][0]).toMatch(/\/api\/v1\/admin\/part-requests\/request-3\/cancel$/);
    expect(JSON.parse(String(calls[3][1].body))).toEqual({ reason: "Job cancelled" });
    for (const [, init] of calls) expect(new Headers(init.headers).get("Authorization")).toBe("Bearer admin-token");
  });
});
