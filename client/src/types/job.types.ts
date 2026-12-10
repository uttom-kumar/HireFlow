import type { ApiResponse } from "@/types/api.types";
import type { ApplicationStage } from "@/types/application.types";
import type { VerifyStatus } from "@/types/company.types";

export type JobType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
export type WorkMode = "ONSITE" | "REMOTE" | "HYBRID";
export type JobStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type JobModerationStatus = "ACTIVE" | "HIDDEN";

export interface IJobSalary {
  min?: number;
  max?: number;
  currency?: string;
  hidden?: boolean;
}

export interface JobCompanySummary {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  location?: string;
  industry?: string;
  verifyStatus?: VerifyStatus;
}

export interface IJob {
  _id: string;
  companyId: string | JobCompanySummary;
  createdBy: string;
  title: string;
  description: string;
  skills: string[];
  type: JobType;
  workMode: WorkMode;
  location: string;
  salary?: IJobSalary;
  experienceLevel: string;
  openings: number;
  status: JobStatus;
  moderationStatus?: JobModerationStatus;
  moderationReason?: string;
  moderatedBy?: string | { _id: string; name?: string; email?: string };
  moderatedAt?: string;
  deadline: string;
  viewCount: number;
  hasApplied?: boolean;
  applicationStage?: ApplicationStage;
  isSaved?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedJobsResponse
  extends Omit<ApiResponse<IJob[]>, "meta"> {
  meta?: JobListMeta;
}

export type PublicJobSort = "newest" | "salary";

export interface GetMyCompanyJobsQuery {
  page?: number;
  limit?: number;
  status?: JobStatus;
}

export interface GetPublicJobsQuery {
  page?: number;
  limit?: number;
  search?: string;
  type?: JobType;
  workMode?: WorkMode;
  location?: string;
  skills?: string;
  salaryMin?: number;
  sort?: PublicJobSort;
}

export interface CreateJobRequest {
  title: string;
  description: string;
  skills: string[];
  type: JobType;
  workMode: WorkMode;
  location: string;
  salary?: IJobSalary;
  experienceLevel: string;
  openings: number;
  deadline: string;
}

export type UpdateJobRequest = Partial<CreateJobRequest>;

export interface UpdateJobArgs {
  id: string;
  body: UpdateJobRequest;
}

export interface UpdateJobStatusArgs {
  id: string;
  status: Extract<JobStatus, "PUBLISHED" | "CLOSED">;
}
