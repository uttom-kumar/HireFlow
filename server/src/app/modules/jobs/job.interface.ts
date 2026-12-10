import { Types } from "mongoose";

export enum JobType {
  FULL_TIME = "FULL_TIME",
  PART_TIME = "PART_TIME",
  CONTRACT = "CONTRACT",
  INTERNSHIP = "INTERNSHIP",
}

export enum WorkMode {
  ONSITE = "ONSITE",
  REMOTE = "REMOTE",
  HYBRID = "HYBRID",
}

export enum JobStatus {
  DRAFT = "DRAFT",
  PUBLISHED = "PUBLISHED",
  CLOSED = "CLOSED",
}

export enum JobModerationStatus {
  ACTIVE = "ACTIVE",
  HIDDEN = "HIDDEN",
}

export interface IJobSalary {
  min?: number;
  max?: number;
  currency?: string;
  hidden?: boolean;
}

export interface IJob {
  _id?: Types.ObjectId;
  companyId: Types.ObjectId;
  createdBy: Types.ObjectId;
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
  moderatedBy?: Types.ObjectId;
  moderatedAt?: Date;
  deadline: Date;
  viewCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}
