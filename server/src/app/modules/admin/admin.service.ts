import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import {
  buildMeta,
  escapeRegex,
  parsePagination,
  sanitizeSearchQuery,
} from "../../utility/queryHelper";
import { VerifyStatus } from "../companies/company.interface";
import { Company } from "../companies/company.model";
import { AccountStatus, Role } from "../users/user.interface";
import { User } from "../users/user.model";

const getAdminCompanies = async (query: Record<string, unknown>) => {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = {};

  if (typeof query.verifyStatus === "string" && query.verifyStatus.trim()) {
    const status = query.verifyStatus.trim().toUpperCase() as VerifyStatus;
    if (!Object.values(VerifyStatus).includes(status)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Invalid verifyStatus filter."
      );
    }
    filter.verifyStatus = status;
  }

  const [companies, total] = await Promise.all([
    Company.find(filter)
      .populate("ownerId", "name email username")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Company.countDocuments(filter),
  ]);

  return {
    companies,
    meta: buildMeta(page, limit, total),
  };
};

const verifyCompany = async (
  companyId: string,
  payload: { status: VerifyStatus.APPROVED | VerifyStatus.REJECTED; rejectReason?: string }
) => {
  const company = await Company.findById(companyId);

  if (!company) {
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  company.verifyStatus = payload.status;
  company.rejectReason =
    payload.status === VerifyStatus.REJECTED
      ? (payload.rejectReason ?? "")
      : "";

  await company.save();

  return company;
};

const getAdminUsers = async (query: Record<string, unknown>) => {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = { isDeleted: false };

  if (typeof query.role === "string" && query.role.trim()) {
    const role = query.role.trim().toUpperCase() as Role;
    if (!Object.values(Role).includes(role)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid role filter.");
    }
    filter.role = role;
  }

  const rawSearch = sanitizeSearchQuery(query.search);
  if (rawSearch) {
    const safeRegex = new RegExp(escapeRegex(rawSearch), "i");
    filter.$or = [
      { name: safeRegex },
      { email: safeRegex },
      { username: safeRegex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    meta: buildMeta(page, limit, total),
  };
};

const updateUserStatus = async (
  targetUserId: string,
  adminUserId: string,
  accountStatus: AccountStatus.ACTIVE | AccountStatus.BLOCKED
) => {
  if (targetUserId === adminUserId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Admin cannot block or update own account status."
    );
  }

  const updatedUser = await User.findByIdAndUpdate(
    targetUserId,
    { accountStatus },
    { new: true, runValidators: true }
  ).select("-password");

  if (!updatedUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found.");
  }

  return updatedUser;
};

export const AdminServices = {
  getAdminCompanies,
  verifyCompany,
  getAdminUsers,
  updateUserStatus,
};
