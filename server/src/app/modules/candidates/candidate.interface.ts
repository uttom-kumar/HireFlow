import { Types } from "mongoose";

export interface IExperience {
  company: string;
  title: string;
  from: Date;
  to?: Date | null;
  current: boolean;
  description?: string;
}

export interface IEducation {
  institute: string;
  degree: string;
  from: Date;
  to?: Date | null;
}

export interface ICandidateLinks {
  github?: string;
  linkedin?: string;
  portfolio?: string;
}

export interface ICandidateProfile {
  _id?: Types.ObjectId;
  userId: Types.ObjectId;
  headline?: string;
  summary?: string;
  skills: string[];
  experience: IExperience[];
  education: IEducation[];
  resumeUrl?: string;
  resumePublicId?: string;
  location?: string;
  expectedSalary?: number | null;
  links?: ICandidateLinks;
  createdAt?: Date;
  updatedAt?: Date;
}
