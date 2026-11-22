import { describe, expect, it, vi } from "vitest";
import { createIdempotencyKey, technicianApi } from "./technician-api";

describe("technicianApi", () => {
  it("uses the backend routes and DTO body for technician job actions", async () => {
    const request = vi.fn(async () => ({}));
    const api = technicianApi(request);
    await api.jobs("ASSIGNED");
    await api.availableJobs();
    await api.accept("job/1");
    await api.reject("job-2", "Outside service area");
    await api.updateStatus("job-3", "COMPLETED", "135790");
    expect(request.mock.calls.map(([route, options]) => [route, options?.method, options?.body])).toEqual([
      ["/v1/jobs?filter=ASSIGNED", undefined, undefined],
      ["/v1/jobs/available", undefined, undefined],
      ["/v1/jobs/job%2F1/accept", "POST", undefined],
      ["/v1/jobs/job-2/reject", "POST", { reason: "Outside service area" }],
      ["/v1/jobs/job-3/status", "POST", { status: "COMPLETED", fixxerCode: "135790" }],
    ]);
  });

  it("sends idempotency keys on inventory additions, returns and keeps query pagination", async () => {
    const request = vi.fn(async () => ({}));
    const api = technicianApi(request);
    const key = "stable-request-key";
    await api.addPart("job", "visit", { isThirdParty: false, sparePartId: "part", quantity: 2, idempotencyKey: key });
    await api.returnPart("job", "visit", "usage", { quantity: 1, idempotencyKey: key });
    await api.transactions(3, 40);
    await api.inventory({ q: "fan motor", category: "AC", page: 2, limit: 20 });
    expect(request.mock.calls.map(([route, options]) => [route, options?.method, options?.body])).toEqual([
      ["/v1/jobs/job/visits/visit/parts", "POST", { isThirdParty: false, sparePartId: "part", quantity: 2, idempotencyKey: key }],
      ["/v1/jobs/job/visits/visit/parts/usage/returns", "POST", { quantity: 1, idempotencyKey: key }],
      ["/v1/jobs/part-transactions?page=3&limit=40", undefined, undefined],
      ["/v1/spare-parts?q=fan+motor&category=AC&page=2&limit=20", undefined, undefined],
    ]);
  });

  it("creates a non-empty request key suitable for retry-safe writes", () => {
    expect(createIdempotencyKey()).toBeTruthy();
  });

  it("uses the approval, reservation, consumption and condition-specific return routes with idempotency keys", async () => {
    const request = vi.fn(async () => ({}));
    const api = technicianApi(request);
    await api.partRequests("job/4", 2, 30);
    await api.createPartRequest("job/4", { visitId: "visit-1", sparePartId: "part-1", quantity: 3, idempotencyKey: "create-key" });
    await api.issuePartRequest("job/4", "request-1", { quantity: 2, idempotencyKey: "issue-key" });
    await api.consumePartRequest("job/4", "request-1", { quantity: 1, serialNumber: "SN-4", idempotencyKey: "consume-key" });
    await api.returnPartRequest("job/4", "request-1", { quantity: 1, condition: "DEFECTIVE", reason: "Cracked casing", idempotencyKey: "return-key" });
    expect(request.mock.calls.map(([route, options]) => [route, options?.method, options?.body])).toEqual([
      ["/v1/jobs/job%2F4/part-requests?page=2&limit=30", undefined, undefined],
      ["/v1/jobs/job%2F4/part-requests", "POST", { visitId: "visit-1", sparePartId: "part-1", quantity: 3, idempotencyKey: "create-key" }],
      ["/v1/jobs/job%2F4/part-requests/request-1/issue", "POST", { quantity: 2, idempotencyKey: "issue-key" }],
      ["/v1/jobs/job%2F4/part-requests/request-1/consume", "POST", { quantity: 1, serialNumber: "SN-4", idempotencyKey: "consume-key" }],
      ["/v1/jobs/job%2F4/part-requests/request-1/returns", "POST", { quantity: 1, condition: "DEFECTIVE", reason: "Cracked casing", idempotencyKey: "return-key" }],
    ]);
  });
});
