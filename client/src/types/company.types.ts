import type { ApiMeta } from "./api.types";
import type { IJob } from "./job.types";

export type VerifyStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ICompany {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  website?: string;
  industry?: string;
  size?: string;
  location?: string;
  about?: string;
  ownerId: string;
  verifyStatus: VerifyStatus;
  rejectReason?: string;
  openJobCount?: number;
  openJobs?: IJob[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CompanyListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface UpdateCompanyArgs {
  id: string;
  body: FormData;
}

export type CompanyMeta = ApiMeta & {
  page?: number;
  limit?: number;
  totalPages?: number;
};
