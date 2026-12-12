import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import {
  buildMeta,
  escapeRegex,
  parsePagination,
  sanitizeSearchQuery,
} from "../../utility/queryHelper";
import { VerifyStatus } from "../companies/company.interface";
import { Company } from "../companies/company.model";
import { JobModerationStatus, JobStatus } from "../jobs/job.interface";
import { Job } from "../jobs/job.model";
import { NotificationType } from "../notifications/notification.interface";
import { NotificationServices } from "../notifications/notification.service";
import { AccountStatus, Role } from "../users/user.interface";
import { User } from "../users/user.model";
import { AuditAction, AuditTargetType } from "./auditLog.interface";
import { AuditLog } from "./auditLog.model";

const recordAuditLog = async (entry: {
  actorId: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: Types.ObjectId | string;
  targetLabel: string;
  reason?: string;
  metadata?: { previousStatus?: string; nextStatus?: string };
}) => {
  try {
    await AuditLog.create({
      actorId: new Types.ObjectId(entry.actorId),
      action: entry.action,
      targetType: entry.targetType,
      targetId: new Types.ObjectId(entry.targetId.toString()),
      targetLabel: entry.targetLabel.slice(0, 200),
      reason: (entry.reason ?? "").slice(0, 500),
      metadata: entry.metadata ?? {},
    });
  } catch (error) {
    // Audit logging failures must never block primary admin actions
    // eslint-disable-next-line no-console
    console.error("Failed to record admin audit log:", error);
  }
};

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
  adminUserId: string,
  payload: { status: VerifyStatus.APPROVED | VerifyStatus.REJECTED; rejectReason?: string }
) => {
  const company = await Company.findById(companyId);

  if (!company) {
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  const previousStatus = company.verifyStatus;
  company.verifyStatus = payload.status;
  company.rejectReason =
    payload.status === VerifyStatus.REJECTED
      ? (payload.rejectReason ?? "")
      : "";

  await company.save();

  await recordAuditLog({
    actorId: adminUserId,
    action:
      payload.status === VerifyStatus.APPROVED
        ? AuditAction.COMPANY_APPROVED
        : AuditAction.COMPANY_REJECTED,
    targetType: AuditTargetType.COMPANY,
    targetId: company._id,
    targetLabel: company.name,
    reason:
      payload.status === VerifyStatus.REJECTED
        ? (payload.rejectReason ?? "")
        : "",
    metadata: {
      previousStatus,
      nextStatus: payload.status,
    },
  });

  await NotificationServices.notifyCompanyMembers(
    company._id,
    [company.ownerId],
    {
      type: NotificationType.COMPANY_VERIFIED,
      title:
        payload.status === VerifyStatus.APPROVED
          ? "Company Verification Approved"
          : "Company Verification Rejected",
      text:
        payload.status === VerifyStatus.APPROVED
          ? `${company.name} has been approved! You can now publish job postings.`
          : `${company.name} verification was rejected${payload.rejectReason ? `: ${payload.rejectReason}` : "."}`,
      link: "/employer/company",
    }
  );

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

  const existingUser = await User.findById(targetUserId)
    .select("accountStatus name email")
    .lean();

  if (!existingUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found.");
  }

  const updatedUser = await User.findByIdAndUpdate(
    targetUserId,
    { accountStatus },
    { returnDocument: "after", runValidators: true }
  ).select("-password");

  if (!updatedUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found.");
  }

  await recordAuditLog({
    actorId: adminUserId,
    action:
      accountStatus === AccountStatus.BLOCKED
        ? AuditAction.USER_BLOCKED
        : AuditAction.USER_UNBLOCKED,
    targetType: AuditTargetType.USER,
    targetId: updatedUser._id,
    targetLabel: updatedUser.email
      ? `${updatedUser.name} (${updatedUser.email})`
      : updatedUser.name,
    metadata: {
      previousStatus: existingUser.accountStatus,
      nextStatus: accountStatus,
    },
  });

  return updatedUser;
};

const getAdminJobs = async (query: Record<string, unknown>) => {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = {};

  if (typeof query.status === "string" && query.status.trim()) {
    const status = query.status.trim().toUpperCase() as JobStatus;
    if (!Object.values(JobStatus).includes(status)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid job status filter.");
    }
    filter.status = status;
  }

  if (
    typeof query.moderationStatus === "string" &&
    query.moderationStatus.trim()
  ) {
    const moderationStatus = query.moderationStatus
      .trim()
      .toUpperCase() as JobModerationStatus;
    if (!Object.values(JobModerationStatus).includes(moderationStatus)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Invalid moderationStatus filter."
      );
    }

    filter.moderationStatus =
      moderationStatus === JobModerationStatus.ACTIVE
        ? { $ne: JobModerationStatus.HIDDEN }
        : JobModerationStatus.HIDDEN;
  }

  const rawSearch = sanitizeSearchQuery(query.search);
  if (rawSearch) {
    const safeRegex = new RegExp(escapeRegex(rawSearch), "i");
    const matchingCompanyIds = await Company.find({ name: safeRegex }).distinct(
      "_id"
    );
    filter.$or = [
      { title: safeRegex },
      { location: safeRegex },
      { skills: safeRegex },
      ...(matchingCompanyIds.length > 0
        ? [{ companyId: { $in: matchingCompanyIds } }]
        : []),
    ];
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate("companyId", "name slug logo verifyStatus location industry")
      .populate("createdBy", "name email username")
      .populate("moderatedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);

  return {
    jobs: jobs.map((job) => ({
      ...job,
      moderationStatus: job.moderationStatus ?? JobModerationStatus.ACTIVE,
    })),
    meta: buildMeta(page, limit, total),
  };
};

const moderateJob = async (
  jobId: string,
  adminUserId: string,
  payload: {
    moderationStatus: JobModerationStatus;
    moderationReason?: string;
  }
) => {
  const job = await Job.findById(jobId);

  if (!job) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  const previousModerationStatus =
    job.moderationStatus ?? JobModerationStatus.ACTIVE;

  job.moderationStatus = payload.moderationStatus;
  job.moderationReason =
    payload.moderationStatus === JobModerationStatus.HIDDEN
      ? (payload.moderationReason ?? "")
      : "";
  job.moderatedBy = new Types.ObjectId(adminUserId);
  job.moderatedAt = new Date();

  await job.save();

  await recordAuditLog({
    actorId: adminUserId,
    action:
      payload.moderationStatus === JobModerationStatus.HIDDEN
        ? AuditAction.JOB_HIDDEN
        : AuditAction.JOB_RESTORED,
    targetType: AuditTargetType.JOB,
    targetId: job._id,
    targetLabel: job.title,
    reason:
      payload.moderationStatus === JobModerationStatus.HIDDEN
        ? (payload.moderationReason ?? "")
        : "",
    metadata: {
      previousStatus: previousModerationStatus,
      nextStatus: payload.moderationStatus,
    },
  });

  const jobCompany = await Company.findById(job.companyId)
    .select("ownerId")
    .lean();

  await NotificationServices.createNotificationsForUsers(
    [job.createdBy, jobCompany?.ownerId],
    {
      type: NotificationType.JOB_MODERATED,
      title:
        payload.moderationStatus === JobModerationStatus.HIDDEN
          ? "Job Hidden by Admin Moderation"
          : "Job Restored by Admin",
      text:
        payload.moderationStatus === JobModerationStatus.HIDDEN
          ? `"${job.title}" was hidden from public listings${payload.moderationReason ? `: ${payload.moderationReason}` : "."}`
          : `"${job.title}" has been restored to active status.`,
      link: "/employer/jobs",
    }
  );

  await job.populate([
    {
      path: "companyId",
      select: "name slug logo verifyStatus location industry",
    },
    { path: "createdBy", select: "name email username" },
    { path: "moderatedBy", select: "name email" },
  ]);

  return job;
};

const getAuditLogs = async (query: Record<string, unknown>) => {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = {};

  if (typeof query.action === "string" && query.action.trim()) {
    const action = query.action.trim().toUpperCase() as AuditAction;
    if (!Object.values(AuditAction).includes(action)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid audit action filter.");
    }
    filter.action = action;
  }

  if (typeof query.targetType === "string" && query.targetType.trim()) {
    const targetType = query.targetType.trim().toUpperCase() as AuditTargetType;
    if (!Object.values(AuditTargetType).includes(targetType)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Invalid audit targetType filter."
      );
    }
    filter.targetType = targetType;
  }

  const rawSearch = sanitizeSearchQuery(query.search);
  if (rawSearch) {
    const safeRegex = new RegExp(escapeRegex(rawSearch), "i");
    filter.$or = [{ targetLabel: safeRegex }, { reason: safeRegex }];
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("actorId", "name email username")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    meta: buildMeta(page, limit, total),
  };
};

export const AdminServices = {
  getAdminCompanies,
  verifyCompany,
  getAdminUsers,
  updateUserStatus,
  getAdminJobs,
  moderateJob,
  getAuditLogs,
};
