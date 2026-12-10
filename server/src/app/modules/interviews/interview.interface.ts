import { Types } from "mongoose";

export enum InterviewMode {
  ONLINE = "ONLINE",
  ONSITE = "ONSITE",
}

export enum InterviewStatus {
  SCHEDULED = "SCHEDULED",
  DONE = "DONE",
  CANCELLED = "CANCELLED",
}

export interface IInterview {
  _id?: Types.ObjectId;
  applicationId: Types.ObjectId;
  companyId: Types.ObjectId;
  candidateId: Types.ObjectId;
  createdBy: Types.ObjectId;
  scheduledAt: Date;
  mode: InterviewMode;
  link?: string;
  location?: string;
  status: InterviewStatus;
  note?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
