import type { ApplicationStage } from "@/types/application.types";
import type { VerifyStatus } from "@/types/company.types";
import type { JobListMeta, JobStatus } from "@/types/job.types";

export type AnalyticsDays = 7 | 30 | 90;
export type AnalyticsJobSort = "applications" | "views" | "conversion";

export interface AnalyticsCompanySummary {
  _id: string;
  name: string;
  slug: string;
  verifyStatus: VerifyStatus;
}

export interface AnalyticsOverview {
  totalJobs: number;
  publishedJobs: number;
  draftJobs: number;
  closedJobs: number;
  totalViews: number;
  totalApplications: number;
  hiredCount: number;
  upcomingInterviews: number;
  viewToApplyRate: number;
  applyToHireRate: number;
}

export interface AnalyticsFunnelItem {
  stage: ApplicationStage;
  count: number;
}

export interface AnalyticsOutcomes {
  rejected: number;
  withdrawn: number;
}

export interface AnalyticsDailyTrendPoint {
  date: string;
  applications: number;
}

export interface AnalyticsJobPerformanceItem {
  _id: string;
  title: string;
  status: JobStatus;
  viewCount: number;
  applications: number;
  hired: number;
  conversionRate: number;
  deadline: string;
  createdAt: string;
}

export interface EmployerAnalyticsData {
  company: AnalyticsCompanySummary;
  days: AnalyticsDays;
  sort: AnalyticsJobSort;
  overview: AnalyticsOverview;
  funnel: AnalyticsFunnelItem[];
  outcomes: AnalyticsOutcomes;
  applicationsOverTime: AnalyticsDailyTrendPoint[];
  jobPerformance: AnalyticsJobPerformanceItem[];
  jobsMeta: JobListMeta;
}

export interface GetEmployerAnalyticsQuery {
  days?: AnalyticsDays;
  sort?: AnalyticsJobSort;
  page?: number;
  limit?: number;
}

export interface AdminOverviewAnalyticsData {
  days: AnalyticsDays;
  range: string;
  users: {
    total: number;
    byRole: {
      CANDIDATE: number;
      EMPLOYER: number;
      SUPER_ADMIN: number;
    };
    byStatus: {
      ACTIVE: number;
      INACTIVE: number;
      BLOCKED: number;
    };
  };
  companies: {
    total: number;
    byStatus: {
      PENDING: number;
      APPROVED: number;
      REJECTED: number;
    };
  };
  jobs: {
    total: number;
    totalViews: number;
    byStatus: {
      DRAFT: number;
      PUBLISHED: number;
      CLOSED: number;
    };
    byModeration: {
      ACTIVE: number;
      HIDDEN: number;
    };
  };
  applications: {
    total: number;
  };
  applicationsOverTime: AnalyticsDailyTrendPoint[];
}

export interface GetAdminAnalyticsOverviewQuery {
  days?: AnalyticsDays;
}
