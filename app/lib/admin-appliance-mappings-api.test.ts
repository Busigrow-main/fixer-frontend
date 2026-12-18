import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addAppliancePhone,
  getApplianceMappingBySerial,
  getApplianceServiceTimeline,
  getCustomerServiceHistory,
  listApplianceMappings,
  mapApplianceToCustomer,
  searchApplianceMappingsByPhone,
} from "./admin-appliance-mappings-api";

describe("admin appliance mapping and customer history API", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses backend list and lookup paths with supported query parameters and auth", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ data: [], total: 0, page: 2, limit: 20 }));
    vi.stubGlobal("fetch", fetchMock);
    await listApplianceMappings("admin-jwt", 2, 20);
    await searchApplianceMappingsByPhone("admin-jwt", "+91 9876543210");
    await getApplianceMappingBySerial("admin-jwt", "ABC/123");
    await getCustomerServiceHistory("admin-jwt", "customer-1", 3, 10);
    await getApplianceServiceTimeline("admin-jwt", "ABC/123", 2, 15);

    const calls = fetchMock.mock.calls as Array<[string, RequestInit]>;
    expect(calls[0][0]).toMatch(/\/api\/v1\/admin\/appliance-mappings\?page=2&limit=20$/);
    expect(new URL(calls[1][0]).searchParams.get("phone")).toBe("+91 9876543210");
    expect(calls[2][0]).toMatch(/\/api\/v1\/admin\/appliance-mappings\/by-serial\/ABC%2F123$/);
    expect(calls[3][0]).toMatch(/\/api\/v1\/admin\/customers\/customer-1\/service-history\?page=3&limit=10$/);
    expect(calls[4][0]).toMatch(/\/api\/v1\/admin\/appliance-mappings\/by-serial\/ABC%2F123\/timeline\?page=2&limit=15$/);
    for (const [, init] of calls) expect(new Headers(init.headers).get("Authorization")).toBe("Bearer admin-jwt");
  });

  it("sends the exact mapping and additional-phone bodies", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ serialNumber: "ABC123", phones: [] }));
    vi.stubGlobal("fetch", fetchMock);
    await mapApplianceToCustomer("admin-jwt", {
      phone: "9876543210",
      serialNumber: "ABC123",
      brand: "Fixxer",
      modelNumber: "X1",
      bookingId: "booking-1",
    });
    await addAppliancePhone("admin-jwt", "ABC123", "9123456789");

    const calls = fetchMock.mock.calls as Array<[string, RequestInit]>;
    expect(calls[0][0]).toMatch(/\/api\/v1\/admin\/appliance-mappings\/map$/);
    expect(JSON.parse(String(calls[0][1].body))).toEqual({ phone: "9876543210", serialNumber: "ABC123", brand: "Fixxer", modelNumber: "X1", bookingId: "booking-1" });
    expect(calls[1][0]).toMatch(/\/api\/v1\/admin\/appliance-mappings\/ABC123\/phones$/);
    expect(JSON.parse(String(calls[1][1].body))).toEqual({ phone: "9123456789" });
  });
});
