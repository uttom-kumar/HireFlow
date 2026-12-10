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

export interface IApplicationMatchDetails {
  version: number;
  skillScore: number | null;
  experienceScore: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  experienceMatched: "MEETS" | "ONE_STEP_BELOW" | "BELOW" | null;
  candidateYears: number;
  candidateStep: number;
  requiredStep: number;
  requiredLevel: string;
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
  matchScore?: number | null;
  matchDetails?: IApplicationMatchDetails | null;
  createdAt?: Date;
  updatedAt?: Date;
}
