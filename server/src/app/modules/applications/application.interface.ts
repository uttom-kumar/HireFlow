import { Types } from "mongoose";

export enum ApplicationStage {
  APPLIED = "APPLIED",
  SCREENING = "SCREENING",
  INTERVIEW = "INTERVIEW",
  OFFER = "OFFER",
  HIRED = "HIRED",
  REJECTED = "REJECTED",
  WITHDRAWN = "WITHDRAWN",
}

export interface IApplicationHistory {
  stage: ApplicationStage;
  by: Types.ObjectId;
  note?: string;
  at: Date;
}

export interface IApplicationNote {
  by: Types.ObjectId;
  text: string;
  at: Date;
}

export interface IApplication {
  _id?: Types.ObjectId;
  jobId: Types.ObjectId;
  candidateId: Types.ObjectId;
  companyId: Types.ObjectId;
  resumeUrl: string;
  resumePublicId: string;
  coverLetter?: string;
  stage: ApplicationStage;
  history: IApplicationHistory[];
  notes: IApplicationNote[];
  matchScore?: number;
  createdAt?: Date;
  updatedAt?: Date;
}
