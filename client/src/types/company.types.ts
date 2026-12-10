import type { ApiMeta } from "./api.types";
import type { IJob } from "./job.types";

export type VerifyStatus = "PENDING" | "APPROVED" | "REJECTED";
export type CompanyRole = "OWNER" | "RECRUITER";
export type MembershipStatus = "INVITED" | "ACTIVE";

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
  myRole?: CompanyRole;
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

export interface CompanyTeamUserSummary {
  _id: string;
  name: string;
  email: string;
  username?: string;
  avatar?: string;
}

export interface ICompanyMember {
  _id: string;
  companyId: string;
  userId: CompanyTeamUserSummary | string;
  role: CompanyRole;
  status: MembershipStatus;
  invitedBy?: { _id: string; name?: string; email?: string } | string;
  joinedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CompanyInvitationSummary {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  industry?: string;
  location?: string;
  verifyStatus: VerifyStatus;
}

export interface ICompanyInvitation {
  _id: string;
  companyId: CompanyInvitationSummary | string;
  userId: string;
  role: CompanyRole;
  status: MembershipStatus;
  invitedBy?: { _id: string; name?: string; email?: string } | string;
  createdAt?: string;
}

export interface InviteMemberArgs {
  companyId: string;
  email: string;
}

export interface RemoveMemberArgs {
  companyId: string;
  memberId: string;
}

export interface RespondInvitationArgs {
  invitationId: string;
  action: "ACCEPT" | "DECLINE";
}
