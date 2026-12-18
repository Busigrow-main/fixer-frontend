export type Identifier = string;

export interface TechnicianReference {
  _id?: Identifier;
  id?: Identifier;
  name?: string;
  phone?: string;
}

export interface TechnicianJob {
  _id?: Identifier;
  jobId?: Identifier;
  status: string;
  serviceType?: string;
  serviceId?: Identifier | { _id?: Identifier; name?: string; slug?: string };
  technicianId?: Identifier | TechnicianReference;
  createdAt?: string;
  preferredVisitDate?: string;
  assignedAt?: string;
  acceptedAt?: string;
  assignmentStatus?: "PENDING_ACCEPTANCE" | "ACCEPTED" | "DECLINED";
  customer?: TechnicianCustomer | null;
  userId?: TechnicianCustomer | Identifier | null;
  address?: TechnicianAddress | null;
  addressData?: TechnicianAddress | null;
  description?: string;
  problem?: string;
  estimatedAmount?: number;
  invoiceData?: TechnicianInvoice;
  otpRequired?: boolean;
  completionOtpVerified?: boolean;
  customerSignatureUrl?: string;
  paymentStatus?: string;
  jobPaymentMethod?: "CASH" | "UPI" | "CARD";
  isBilled?: boolean;
  jobClosed?: boolean;
  [key: string]: unknown;
}

export interface TechnicianCustomer {
  _id?: Identifier;
  fullName?: string;
  phone?: string;
  email?: string;
}

export interface TechnicianAddress {
  text?: string;
  address?: string;
  street?: string;
  landmark?: string;
  city?: string;
  state?: string;
  zip?: string;
  pincode?: string;
}

export interface TechnicianInvoice {
  serviceTotal?: number;
  partsTotal?: number;
  additionalCharges?: Array<{ label: string; amount: number }>;
  totalAmount?: number;
  [key: string]: unknown;
}

export interface TechnicianJobSheet {
  jobId: Identifier;
  status: string;
  assignmentStatus?: string;
  isBilled: boolean;
  jobClosed: boolean;
  jobSheetRevision: number;
  jobSheetUpdatedAt?: string | null;
  jobSheetUpdatedBy?: string;
  productDetails: { brand?: string; modelNumber?: string; serialNumber?: string };
  jobDetails: Record<string, string | undefined>;
  invoiceData: TechnicianInvoice;
  completionData: { remarks?: string; images?: string[]; [key: string]: unknown };
  visits: TechnicianVisit[];
  serviceType?: string;
  parentId?: Identifier | null;
  isWarrantyClaim: boolean;
  originalParts: unknown[];
  selfPartFeePreview: { feePerLine: number; selfPartCount: number; totalFee: number };
  technicianSettlement: Record<string, unknown>;
  editable: boolean;
}

export interface TechnicianVisit {
  _id: Identifier;
  visitOrder?: number;
  scheduledDate?: string;
  timeIn?: string;
  timeOut?: string;
  status?: string;
  jobDescription?: string;
  partsUsed?: TechnicianPartUsage[];
  [key: string]: unknown;
}

export interface TechnicianPartUsage {
  _id: Identifier;
  sparePartId?: Identifier | InventoryPart;
  partRequestId?: Identifier | null;
  quantity: number;
  cost?: number;
  partName?: string;
  isThirdParty?: boolean;
  sourcedBy?: "INVENTORY" | "SELF";
  stockDeducted?: boolean;
  platformFeeApplied?: boolean;
  vendor?: string;
  warrantyInfo?: string;
  warrantyMonths?: number;
  installedAt?: string;
  serialNumber?: string;
  warrantyCovered?: boolean;
  [key: string]: unknown;
}

export interface InventoryPart {
  _id: Identifier;
  sku?: string;
  name: string;
  price: number;
  pricePaise?: number;
  stock: number;
  reservedStock?: number;
  quarantinedStock?: number;
  partNumber?: string;
  partCategory?: string;
  warrantyMonths?: number | null;
}

export interface PartInventoryTransaction {
  transactionId: Identifier;
  type: "RESERVE" | "RELEASE" | "ISSUE" | "CONSUME" | "RETURN";
  quantity: number;
  returnCondition?: "UNUSED" | "DEFECTIVE" | null;
  partRequest?: {
    id: Identifier;
    status?: TechnicianPartRequestStatus;
    requestedQuantity?: number;
    approvedQuantity?: number;
  } | null;
  sparePart: {
    id: Identifier;
    name?: string;
    sku?: string;
    partNumber?: string;
    partCategory?: string;
    price?: number;
  } | null;
  booking: {
    id: Identifier;
    status?: string;
    serviceId?: { name?: string } | Identifier;
    createdAt?: string;
  } | null;
  visit: { id: Identifier; status?: string; visitOrder?: number; scheduledDate?: string } | null;
  relatedIssue: {
    id: Identifier;
    type?: "ISSUE" | "RETURN";
    quantity?: number;
    createdAt?: string;
  } | null;
  timestamp: string;
}

export type TechnicianPartRequestStatus =
  "PENDING" | "APPROVED" | "PARTIALLY_ISSUED" | "ISSUED" | "FULFILLED" | "DENIED" | "CANCELLED";

export interface TechnicianPartRequest {
  _id: Identifier;
  technicianId: Identifier | { _id: Identifier; name?: string; phone?: string };
  bookingId:
    | Identifier
    | {
        _id: Identifier;
        status?: string;
        createdAt?: string;
        contactPhone?: string;
        serviceType?: string;
        productDetails?: TechnicianJob["productDetails"];
      };
  visitId:
    Identifier | { _id: Identifier; visitOrder?: number; status?: string; scheduledDate?: string };
  sparePartId: Identifier | InventoryPart;
  requestedQuantity: number;
  approvedQuantity: number;
  issuedQuantity: number;
  consumedQuantity: number;
  unusedReturnedQuantity: number;
  defectiveReturnedQuantity: number;
  status: TechnicianPartRequestStatus;
  idempotencyKey: string;
  rev?: number;
  handoverConfirmedBy?: Identifier;
  handoverConfirmedAt?: string;
  createdAt?: string;
  reviewedAt?: string;
  events: Array<{
    action: string;
    quantity?: number;
    actorRole: "ADMIN" | "TECHNICIAN";
    actorId: Identifier;
    reason?: string;
    occurredAt: string;
  }>;
}

export interface TechnicianOtpResponse {
  sent: boolean;
  devOtp?: string;
}

export interface TechnicianAuthUser {
  _id: Identifier;
  phone?: string;
  fullName?: string;
  role: string;
  technician: {
    id: Identifier;
    name: string;
    phone: string;
    onboardingStatus: string;
    verificationStatus: string;
    profileCompleted: boolean;
    joiningFeePaid: boolean;
    idVerified: boolean;
    isActive: boolean;
  };
}

export interface TechnicianAuthResponse {
  accessToken: string;
  refreshToken: string;
  user: TechnicianAuthUser;
  isNew: boolean;
}

export interface TechnicianJobSheetSaveRequest {
  productDetails?: { brand?: string; modelNumber?: string; serialNumber?: string };
  jobDetails?: Record<string, string>;
  invoice?: { serviceTotal?: number; additionalCharges?: Array<{ label: string; amount: number }> };
  expectedRevision?: number;
  images?: string[];
  remarks?: string;
}

export interface TechnicianVisitRequest {
  visitId?: Identifier;
  jobDescription?: string;
  timeIn?: string;
  timeOut?: string;
  scheduledDate?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ReturnInventoryPartRequest {
  quantity: number;
  idempotencyKey: string;
}

export type AddTechnicianPartRequest =
  | {
      isThirdParty: false;
      sparePartId: Identifier;
      quantity: number;
      idempotencyKey: string;
      serialNumber?: string;
      installedAt?: string;
      warrantyMonths?: number;
      replacedUsageId?: Identifier;
    }
  | {
      isThirdParty: true;
      partName: string;
      quantity?: number;
      cost: number;
      vendor?: string;
      warrantyInfo?: string;
      serialNumber?: string;
      installedAt?: string;
      warrantyMonths?: number;
      replacedUsageId?: Identifier;
    };
