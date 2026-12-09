import type { ApiResponse } from "@/types/api.types";
import type { AccountStatus, IUser, Role } from "@/types/auth.types";
import type { ICompany, VerifyStatus } from "@/types/company.types";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedApiResponse<T> extends Omit<ApiResponse<T>, "meta"> {
  meta?: PaginationMeta;
}

export interface AdminCompanyOwner {
  _id: string;
  name: string;
  email: string;
  username: string;
}

export interface AdminCompanyItem extends Omit<ICompany, "ownerId"> {
  ownerId: AdminCompanyOwner | string;
}

export interface GetAdminCompaniesQuery {
  page?: number;
  limit?: number;
  verifyStatus?: VerifyStatus;
}

export interface VerifyCompanyPayload {
  id: string;
  status: "APPROVED" | "REJECTED";
  rejectReason?: string;
}

export type AdminUserItem = IUser;

export interface GetAdminUsersQuery {
  page?: number;
  limit?: number;
  role?: Role;
  search?: string;
}

export interface UpdateUserStatusPayload {
  id: string;
  accountStatus: Extract<AccountStatus, "ACTIVE" | "BLOCKED">;
}
