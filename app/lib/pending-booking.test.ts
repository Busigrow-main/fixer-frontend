import {
  clearPendingBookingDraft,
  loadPendingBookingDraft,
  PENDING_BOOKING_STORAGE_KEY,
  savePendingBookingDraft,
  type PendingBookingDraft,
} from "./pending-booking";

describe("pending booking storage", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };

  const draft: Omit<PendingBookingDraft, "version" | "savedAt"> = {
    serviceId: "service-1",
    subCategoryId: "sub-category-1",
    serviceSlug: "ac-repair",
    serviceName: "AC repair",
    subCategoryName: "Split AC",
    priceLabel: "₹499",
    name: "Alex Customer",
    phone: "9876543210",
    brand: "LG",
    zip: "800001",
    address: "12 MG Road",
    description: "Not cooling",
    preferredVisitDate: "2026-12-05",
    preferredVisitSlot: "MORNING",
    returnPath: "/services/ac-repair",
  };

  beforeEach(() => {
    values.clear();
    vi.stubGlobal("window", { sessionStorage: storage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("persists the complete booking draft for the login handoff", () => {
    savePendingBookingDraft(draft);

    expect(loadPendingBookingDraft()).toMatchObject({
      ...draft,
      version: 1,
    });
  });

  it("clears the draft after booking confirmation", () => {
    savePendingBookingDraft(draft);

    clearPendingBookingDraft();

    expect(values.has(PENDING_BOOKING_STORAGE_KEY)).toBe(false);
    expect(loadPendingBookingDraft()).toBeNull();
  });

  it("surfaces storage failures so the form can stop before redirecting", () => {
    vi.stubGlobal("window", {
      sessionStorage: {
        ...storage,
        setItem: () => {
          throw new Error("storage unavailable");
        },
      },
    });

    expect(() => savePendingBookingDraft(draft)).toThrow("storage unavailable");
  });
});
