export interface ICandidateExperience {
  company: string;
  title: string;
  from: string;
  to?: string | null;
  current: boolean;
  description?: string;
}

export interface ICandidateEducation {
  institute: string;
  degree: string;
  from: string;
  to?: string | null;
}

export interface ICandidateLinks {
  github?: string;
  linkedin?: string;
  portfolio?: string;
}

export interface ICandidateProfile {
  _id?: string;
  userId: string;
  headline?: string;
  summary?: string;
  skills: string[];
  experience: ICandidateExperience[];
  education: ICandidateEducation[];
  location?: string;
  expectedSalary?: number | null;
  links?: ICandidateLinks;
  hasResume: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpsertCandidateProfileRequest {
  headline?: string;
  summary?: string;
  skills: string[];
  experience: ICandidateExperience[];
  education: ICandidateEducation[];
  location?: string;
  expectedSalary?: number | null;
  links?: ICandidateLinks;
}

export interface ResumeUploadResponse {
  hasResume: boolean;
  updatedAt?: string;
}

export interface SignedResumeUrlResponse {
  url: string;
  expiresIn: number;
  expiresAt: string;
}
