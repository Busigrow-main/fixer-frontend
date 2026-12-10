import type { Identifier } from "./technician";

export type PerformanceSummaryGenerationStatus = "PREPARING" | "COMPLETED" | "FAILED";

export interface TechnicianPerformanceBreakdown {
  technicianId: Identifier | { _id?: Identifier; name?: string };
  completedJobs: number;
  earnings: number;
  settlementsPrepared?: number;
  settlementsApproved?: number;
  settlementsPaid?: number;
  failedSettlementPreparations?: number;
  disputedSettlements?: number;
}

export interface ServicePerformanceBreakdown {
  serviceId?: Identifier | { _id?: Identifier; name?: string };
  serviceType?: string;
  totalJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  earnings?: number;
  settlementsPrepared?: number;
  settlementsApproved?: number;
  settlementsPaid?: number;
  failedSettlementPreparations?: number;
  disputedSettlements?: number;
}

export interface PerformanceMetricBreakdown {
  technicianId?: Identifier | { _id?: Identifier; name?: string };
  serviceType?: string;
  totalJobs: number;
  completedJobs: number;
  pendingJobs: number;
  cancelledJobs: number;
  completionRateNumerator: number;
  earnings: number;
  backlogAgeTotalMs: number;
  backlogAgeJobs: number;
  assignmentDelayTotalMs: number;
  assignmentDelayJobs: number;
  completionTimeTotalMs: number;
  completionTimeJobs: number;
  partsWaitTotalMs: number;
  partsWaitJobs: number;
  partsWaitIntervals: number;
  repeatRepairJobs: number;
  repeatRepairEligibleJobs: number;
  firstVisitCompletedJobs: number;
  firstVisitEligibleJobs: number;
  feedbackRatingTotal: number;
  feedbackRatingCount: number;
  settlementsPrepared: number;
  settlementsApproved: number;
  settlementsPaid: number;
  failedSettlementPreparations: number;
  disputedSettlements: number;
}

export interface PerformanceSummary {
  _id: Identifier;
  businessDate: string;
  timeZone: string;
  windowStart: string;
  windowEnd: string;
  totalJobs: number;
  completedJobs: number;
  pendingJobs: number;
  cancelledJobs: number;
  completionRate: number;
  completionRateNumerator: number;
  totalTechnicianEarnings: number;
  totalSettlementsPrepared: number;
  totalSettlementsApproved: number;
  totalSettlementsPaid: number;
  failedSettlementPreparations: number;
  disputedSettlements: number;
  backlogAgeAverageMs?: number | null;
  backlogAgeJobs: number;
  assignmentDelayAverageMs?: number | null;
  assignmentDelayJobs: number;
  completionTimeAverageMs?: number | null;
  completionTimeJobs: number;
  partsWaitAverageMs?: number | null;
  partsWaitJobs: number;
  partsWaitIntervals: number;
  repeatRepairRate?: number | null;
  repeatRepairJobs: number;
  repeatRepairEligibleJobs: number;
  firstVisitCompletionRate?: number | null;
  firstVisitCompletedJobs: number;
  firstVisitEligibleJobs: number;
  averageFeedbackRating?: number | null;
  feedbackRatingCount: number;
  technicianBreakdown: TechnicianPerformanceBreakdown[];
  serviceBreakdown: ServicePerformanceBreakdown[];
  metricsByTechnicianAndServiceType: PerformanceMetricBreakdown[];
  generationStatus: PerformanceSummaryGenerationStatus;
  generationFailureReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PerformanceSummaryQuery {
  date?: string;
  fromDate?: string;
  toDate?: string;
  technicianId?: Identifier;
  serviceType?: string;
  page?: number;
  limit?: number;
}

export interface PerformanceSummaryList {
  data: PerformanceSummary[];
  total: number;
  page: number;
  limit: number;
}
