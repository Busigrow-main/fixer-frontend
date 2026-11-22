import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL, normalizeApiBaseUrl } from "@/app/config";
import { ApiError, apiFetch, buildApiUrl } from "./api-client";
import type { BookingApplianceReference, CustomerApplianceMapping } from "@/app/types/customer-history";
import type { PartInventoryTransaction } from "@/app/types/technician";
import type { SettlementItem } from "@/app/types/settlement";

describe("apiFetch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("normalizes both version suffixes while preserving any gateway prefix", () => {
    expect(normalizeApiBaseUrl("https://api.example.test/api/v1")).toBe("https://api.example.test");
    expect(normalizeApiBaseUrl("https://api.example.test/v1/")).toBe("https://api.example.test");
    expect(normalizeApiBaseUrl("https://api.example.test/gateway/api/v1")).toBe("https://api.example.test/gateway");
  });

  it("does not duplicate version prefixes when building either route form", () => {
    expect(buildApiUrl("https://api.example.test/api/v1", "/v1/jobs"))
      .toBe("https://api.example.test/v1/jobs");
    expect(buildApiUrl("https://api.example.test/v1", "/api/v1/admin/settlements"))
      .toBe("https://api.example.test/api/v1/admin/settlements");
  });

  it("models nullable booking appliance ids and complete appliance mappings", () => {
    const appliance: BookingApplianceReference = {
      id: null,
      serialNumber: "SN-1",
      brand: "Fixxer",
      modelNumber: "M1",
      mappedAt: null,
    };
    const mapping: CustomerApplianceMapping = {
      _id: "mapping-1",
      serialNumber: "SN-1",
      phones: ["9876543210"],
      primaryBookingId: null,
      bookingIds: [],
    };

    expect(appliance.id).toBeNull();
    expect(mapping).toMatchObject({ phones: ["9876543210"], primaryBookingId: null });
  });

  it("uses the backend's fixed inventory and settlement item enums", () => {
    const inventoryTypes: PartInventoryTransaction["type"][] = ["ISSUE", "RETURN"];
    const claimStatuses: SettlementItem["claimStatus"][] = ["CLAIMED", "FINALIZED", "RELEASED"];
    expect(inventoryTypes).toHaveLength(2);
    expect(claimStatuses).toHaveLength(3);
  });

  it("supports both backend route prefixes", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/v1/jobs");
    await apiFetch("/api/v1/admin/performance-summaries");

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${API_BASE_URL}/v1/jobs`,
      `${API_BASE_URL}/api/v1/admin/performance-summaries`,
    ]);
  });

  it("adds the bearer token and JSON encodes object bodies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ saved: true }));
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/v1/jobs/job-1/job-sheet", {
      method: "PUT",
      token: "technician-token",
      body: { remarks: "Checked" },
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer technician-token");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ remarks: "Checked" }));
  });

  it("passes through empty success responses and caller headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch("/v1/jobs/job-1/accept", {
      method: "POST",
      headers: { "X-Request-Id": "req-1" },
    })).resolves.toBeUndefined();
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get("X-Request-Id")).toBe("req-1");
  });

  it("normalizes backend validation errors into ApiError", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(
      { statusCode: 400, message: ["quantity must be an integer", "quantity must not be less than 1"] },
      { status: 400 },
    )));

    try {
      await apiFetch("/v1/jobs/job-1/visits/visit-1/parts");
      throw new Error("Expected the API request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 400,
        message: "quantity must be an integer, quantity must not be less than 1",
      });
    }
  });

  it("rejects route paths outside the supported API versions", async () => {
    await expect(apiFetch("/auth/login")).rejects.toBeInstanceOf(TypeError);
  });
});
