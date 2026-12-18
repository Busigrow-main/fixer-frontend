import { afterEach, describe, expect, it, vi } from "vitest";
import { generatePerformanceSummary, getPerformanceSummary, listPerformanceSummaries } from "./admin-performance-api";

describe("admin performance API", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses supported list query parameters and the existing admin token", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ data: [], total: 0, page: 2, limit: 20 }));
    vi.stubGlobal("fetch", fetchMock);

    await listPerformanceSummaries("admin-jwt", {
      fromDate: "2026-11-01",
      toDate: "2026-11-20",
      technicianId: "abc123",
      serviceType: "REPAIR & MAINTENANCE",
      page: 2,
      limit: 20,
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/api/v1/admin/performance-summaries?");
    const parsed = new URL(url);
    expect(parsed.searchParams.get("fromDate")).toBe("2026-11-01");
    expect(parsed.searchParams.get("toDate")).toBe("2026-11-20");
    expect(parsed.searchParams.get("technicianId")).toBe("abc123");
    expect(parsed.searchParams.get("serviceType")).toBe("REPAIR & MAINTENANCE");
    expect(parsed.searchParams.get("page")).toBe("2");
    expect(parsed.searchParams.get("limit")).toBe("20");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer admin-jwt");
  });

  it("requests a date detail using the exact date route", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ businessDate: "2026-11-21" }));
    vi.stubGlobal("fetch", fetchMock);
    await getPerformanceSummary("admin-jwt", "2026-11-21");
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/v1\/admin\/performance-summaries\/2026-11-21$/);
  });

  it("supports filtered details and retrying generation for a failed report", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ businessDate: "2026-11-21" }));
    vi.stubGlobal("fetch", fetchMock);
    await getPerformanceSummary("admin-jwt", "2026-11-21", { technicianId: "tech-1", serviceType: "REPAIR" });
    await generatePerformanceSummary("admin-jwt", "2026-11-21");
    expect(fetchMock.mock.calls[0][0]).toContain("technicianId=tech-1&serviceType=REPAIR");
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/v1\/admin\/performance-summaries\/2026-11-21\/generate$/);
    expect(fetchMock.mock.calls[1][1].method).toBe("POST");
  });
});
