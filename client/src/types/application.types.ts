import type { ApiResponse } from "@/types/api.types";
import type { ICandidateProfile } from "@/types/candidate.types";
import type {
  IJob,
  IJobMatchBreakdown,
  JobType,
  WorkMode,
} from "@/types/job.types";

export type ApplicationStage =
  | "APPLIED"
  | "SCREENING"
  | "INTERVIEW"
  | "OFFER"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

export interface IApplicationActor {
  _id: string;
  name: string;
  role?: string;
}

export interface IApplicationHistoryItem {
  stage: ApplicationStage;
  by: string | IApplicationActor;
  note?: string;
  at: string;
}

export interface IApplicationJobSummary {
  _id: string;
  title: string;
  type: JobType;
  workMode: WorkMode;
  location: string;
  status: string;
  deadline: string;
}

export interface IApplicationCompanySummary {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  location?: string;
}

export interface IApplicationCandidateSummary {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  slug?: string;
}

export interface IApplicationNote {
  _id?: string;
  by: string | IApplicationActor;
  text: string;
  at: string;
}

export type CandidateSnapshotProfile = Omit<ICandidateProfile, "hasResume">;

export interface IApplicationMatchDetails extends IJobMatchBreakdown {
  matchedSkills: string[];
  missingSkills: string[];
}

export type ApplicationSortOption = "newest" | "matchScore";

export interface IApplication {
  _id: string;
  jobId: string | IApplicationJobSummary;
  candidateId: string | IApplicationCandidateSummary;
  companyId: string | IApplicationCompanySummary;
  coverLetter?: string;
  stage: ApplicationStage;
  history: IApplicationHistoryItem[];
  notes?: IApplicationNote[];
  candidateProfile?: CandidateSnapshotProfile | null;
  matchScore?: number | null;
  matchDetails?: IApplicationMatchDetails | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedApplicationsResponse
  extends Omit<ApiResponse<IApplication[]>, "meta"> {
  meta?: ApplicationListMeta;
}

export interface GetMyApplicationsQuery {
  page?: number;
  limit?: number;
  stage?: ApplicationStage;
}

export interface GetJobApplicationsQuery {
  jobId: string;
  page?: number;
  limit?: number;
  stage?: ApplicationStage;
  sort?: ApplicationSortOption;
}

export interface ApplyJobArgs {
  jobId: string;
  coverLetter?: string;
}

export interface UpdateApplicationStageArgs {
  id: string;
  stage: ApplicationStage;
  note?: string;
}

export interface AddApplicationNoteArgs {
  id: string;
  text: string;
}

export interface ISavedJob {
  _id: string;
  userId: string;
  jobId: IJob | null;
  createdAt: string;
  updatedAt: string;
}

export interface GetSavedJobsQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedSavedJobsResponse
  extends Omit<ApiResponse<ISavedJob[]>, "meta"> {
  meta?: ApplicationListMeta;
}
