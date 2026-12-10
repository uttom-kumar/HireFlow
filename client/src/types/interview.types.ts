import type {
  IApplicationCompanySummary,
  IApplicationJobSummary,
} from "@/types/application.types";

export type InterviewMode = "ONLINE" | "ONSITE";
export type InterviewStatus = "SCHEDULED" | "DONE" | "CANCELLED";

export interface IInterviewActor {
  _id: string;
  name?: string;
  email?: string;
}

export interface IInterviewApplicationSummary {
  _id: string;
  stage?: string;
  jobId: string | IApplicationJobSummary;
  companyId: string | IApplicationCompanySummary;
}

export interface IInterview {
  _id: string;
  applicationId: string | IInterviewApplicationSummary;
  companyId: string;
  candidateId: string;
  createdBy: string | IInterviewActor;
  scheduledAt: string;
  mode: InterviewMode;
  link?: string;
  location?: string;
  status: InterviewStatus;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScheduleInterviewRequest {
  applicationId: string;
  scheduledAt: string;
  mode: InterviewMode;
  link?: string;
  location?: string;
  note?: string;
}

export interface RescheduleInterviewRequest {
  id: string;
  applicationId: string;
  scheduledAt: string;
  mode: InterviewMode;
  link?: string;
  location?: string;
  note?: string;
}

export interface UpdateInterviewStatusRequest {
  id: string;
  applicationId: string;
  status: Extract<InterviewStatus, "DONE" | "CANCELLED">;
  note?: string;
}

export interface GetMyInterviewsQuery {
  upcoming?: boolean;
  status?: InterviewStatus;
}
