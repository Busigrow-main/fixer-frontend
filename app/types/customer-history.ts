import type { Identifier, PaginatedResponse, TechnicianVisit } from "./technician";

export interface CustomerProfile {
  _id: Identifier;
  fullName?: string;
  phone?: string;
  email?: string;
  role?: string;
  createdAt?: string;
}

/** Mapping record returned by the appliance-mapping APIs. */
export interface CustomerApplianceMapping {
  _id: Identifier;
  serialNumber: string;
  phones: string[];
  primaryBookingId: Identifier | null;
  bookingIds: Identifier[];
  brand?: string;
  modelNumber?: string;
  mappedAt?: string | null;
  mappedBy?: string;
  updatedAt?: string;
}

/** Appliance link embedded in a customer-history booking (distinct from a mapping record). */
export interface BookingApplianceReference {
  id: Identifier | null;
  serialNumber: string;
  brand: string;
  modelNumber: string;
  mappedAt: string | null;
}

/** Appliance row returned as part of the paginated customer service-history response. */
export interface CustomerHistoryAppliance {
  _id: Identifier;
  serialNumber: string;
  brand?: string;
  modelNumber?: string;
  mappedAt?: string | null;
  createdAt?: string;
  bookingIds: Identifier[];
  serviceBookingIds: Identifier[];
}

export interface CustomerServiceBooking {
  _id: Identifier;
  createdAt?: string;
  updatedAt?: string;
  status: string;
  parentId?: Identifier | null;
  claimBookingIds?: Identifier[];
  correctiveBookingIds?: Identifier[];
  invoiceData?: Record<string, unknown> | null;
  changeHistory?: Array<Record<string, unknown>>;
  assignmentStatus?: string;
  serviceType?: string;
  serviceId?: Identifier | { _id?: Identifier; name?: string; slug?: string };
  technicianId?: Identifier | { _id?: Identifier; name?: string; phone?: string };
  contactPhone?: string;
  productDetails?: { brand?: string; modelNumber?: string; serialNumber?: string };
  appliance?: BookingApplianceReference | null;
  visits?: TechnicianVisit[];
  partsHistory?: {
    availability: "RECORDED" | "NO_PARTS_RECORDED";
    data: Array<Record<string, unknown>>;
    inventoryTransactions: Array<Record<string, unknown>>;
    note?: string | null;
  };
  warranties?: Array<Record<string, unknown>>;
  feedback?: Record<string, unknown> | null;
  warrantyClaims?: Record<string, unknown>;
  jobCompletion?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface CustomerServiceHistory {
  customer: CustomerProfile;
  pagination: Omit<PaginatedResponse<never>, "data">;
  appliances: CustomerHistoryAppliance[];
  bookings: CustomerServiceBooking[];
  unifiedTimeline: CustomerHistoryTimelineEvent[];
  historyLimitations: string[];
}

export interface CustomerHistoryTimelineEvent {
  type: 'booking' | 'job_completion' | 'cancellation' | 'payment' | 'invoice' | 'visit' | 'part_transaction' | 'warranty' | 'feedback' | 'follow_up';
  timestamp: string;
  bookingId: string;
  data: Record<string, unknown>;
}

export interface ApplianceMappingSearchResult {
  phone: string;
  user: CustomerProfile | null;
  bookings: Array<Pick<CustomerServiceBooking, "_id" | "status" | "contactPhone" | "createdAt" | "productDetails"> & { serviceName?: string }>;
  appliances: CustomerApplianceMapping[];
}

/** Paginated enriched timeline returned for one exact appliance serial. */
export interface ApplianceServiceTimeline {
  appliance: CustomerApplianceMapping;
  customers: CustomerProfile[];
  primaryBooking: (Pick<CustomerServiceBooking, "_id" | "createdAt" | "status" | "serviceType" | "productDetails"> & { serviceName?: string | null }) | null;
  pagination: Omit<PaginatedResponse<never>, "data">;
  bookings: CustomerServiceBooking[];
  historyLimitations: string[];
}
