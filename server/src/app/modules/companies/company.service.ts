import httpStatus from "http-status-codes";
import mongoose from "mongoose";
import { deleteImageFromCloudinary } from "../../config/cloudinary.config";
import AppError from "../../errorHelpers/appError";
import {
  buildMeta,
  escapeRegex,
  parsePagination,
  sanitizeSearchQuery,
} from "../../utility/queryHelper";
import { getSavedJobIdSet } from "../../utility/savedJobHelper";
import { JobModerationStatus } from "../jobs/job.interface";
import { NotificationType } from "../notifications/notification.interface";
import { NotificationServices } from "../notifications/notification.service";
import { Role } from "../users/user.interface";
import { User } from "../users/user.model";
import { ICompany, VerifyStatus } from "./company.interface";
import { Company } from "./company.model";
import { CompanyRole, MembershipStatus } from "./membership.interface";
import { Membership } from "./membership.model";

const cleanupUploadedLogo = async (logoFile?: Express.Multer.File) => {
  if (logoFile?.path) {
    await deleteImageFromCloudinary(logoFile.path);
  }
};

const generateUniqueSlug = async (name: string): Promise<string> => {
  const baseSlug =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "company";

  const existingCompanies = await Company.find({
    slug: { $regex: `^${escapeRegex(baseSlug)}(?:-\\d+)?$` },
  })
    .select("slug")
    .lean();

  if (existingCompanies.length === 0) {
    return baseSlug;
  }

  const takenSlugs = new Set(existingCompanies.map((item) => item.slug));
  if (!takenSlugs.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;
  while (takenSlugs.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }

  return `${baseSlug}-${suffix}`;
};

const createCompany = async (
  userId: string,
  payload: Partial<ICompany>,
  logoFile?: Express.Multer.File
) => {
  const [existingOwnedCompany, existingMembership] = await Promise.all([
    Company.exists({ ownerId: userId }),
    Membership.exists({ userId, status: MembershipStatus.ACTIVE }),
  ]);

  if (existingOwnedCompany || existingMembership) {
    await cleanupUploadedLogo(logoFile);
    throw new AppError(
      httpStatus.CONFLICT,
      "Employer can only create one company."
    );
  }

  const slug = await generateUniqueSlug(payload.name as string);

  const company = await Company.create({
    name: payload.name,
    slug,
    logo: logoFile?.path ?? "",
    website: payload.website ?? "",
    industry: payload.industry ?? "",
    size: payload.size ?? "",
    location: payload.location ?? "",
    about: payload.about ?? "",
    ownerId: userId,
    verifyStatus: VerifyStatus.PENDING,
  });

  try {
    await Membership.create({
      companyId: company._id,
      userId,
      role: CompanyRole.OWNER,
      status: MembershipStatus.ACTIVE,
      joinedAt: new Date(),
    });
  } catch (error) {
    await Company.deleteOne({ _id: company._id });
    await cleanupUploadedLogo(logoFile);
    throw error;
  }

  return company;
};

const ensureOwnerAccess = async (companyId: string, userId: string) => {
  const company = await Company.findById(companyId);

  if (!company) {
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  const isOwnerMembership = await Membership.exists({
    companyId: company._id,
    userId,
    role: CompanyRole.OWNER,
    status: MembershipStatus.ACTIVE,
  });

  if (!isOwnerMembership && company.ownerId.toString() !== userId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Only the company owner can perform this action."
    );
  }

  return company;
};

const getMyCompany = async (userId: string) => {
  const membership = await Membership.findOne({
    userId,
    status: MembershipStatus.ACTIVE,
  }).lean();

  if (membership) {
    const company = await Company.findById(membership.companyId).lean();
    if (!company) {
      throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
    }
    return {
      ...company,
      myRole: membership.role,
    };
  }

  const ownedCompany = await Company.findOne({ ownerId: userId }).lean();
  if (!ownedCompany) {
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  return {
    ...ownedCompany,
    myRole: CompanyRole.OWNER,
  };
};

const updateCompany = async (
  companyId: string,
  userId: string,
  payload: Partial<ICompany>,
  logoFile?: Express.Multer.File
) => {
  let company;
  try {
    company = await ensureOwnerAccess(companyId, userId);
  } catch (error) {
    await cleanupUploadedLogo(logoFile);
    throw error;
  }

  const updateData: Partial<ICompany> = {};
  if (payload.name !== undefined) updateData.name = payload.name;
  if (payload.website !== undefined) updateData.website = payload.website;
  if (payload.industry !== undefined) updateData.industry = payload.industry;
  if (payload.size !== undefined) updateData.size = payload.size;
  if (payload.location !== undefined) updateData.location = payload.location;
  if (payload.about !== undefined) updateData.about = payload.about;
  if (logoFile?.path) updateData.logo = logoFile.path;

  const updatedCompany = await Company.findByIdAndUpdate(
    companyId,
    updateData,
    {
      new: true,
      runValidators: true,
    }
  );

  if (logoFile?.path && company.logo) {
    await deleteImageFromCloudinary(company.logo);
  }

  return updatedCompany;
};

const getCompanyBySlug = async (
  slug: string,
  userId?: string,
  userRole?: string
) => {
  const normalizedSlug = slug.trim().toLowerCase();

  const company = await Company.findOne({
    slug: normalizedSlug,
    verifyStatus: VerifyStatus.APPROVED,
  })
    .select("-ownerId -rejectReason")
    .lean();

  if (!company) {
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  let openJobCount = 0;
  let openJobs: Array<Record<string, unknown>> = [];

  const JobModel = mongoose.models.Job;
  if (JobModel) {
    const openJobFilter = {
      companyId: company._id,
      status: "PUBLISHED",
      moderationStatus: { $ne: JobModerationStatus.HIDDEN },
      deadline: { $gt: new Date() },
    };

    const [count, rawJobs] = await Promise.all([
      JobModel.countDocuments(openJobFilter),
      JobModel.find(openJobFilter)
        .select("-createdBy")
        .populate("companyId", "name slug logo location industry")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const savedIdSet = await getSavedJobIdSet(
      userId,
      userRole,
      rawJobs.map((job) => job._id as mongoose.Types.ObjectId)
    );

    openJobCount = count;
    openJobs = rawJobs.map((job) => {
      const salary = job.salary as
        | { min?: number; max?: number; currency?: string; hidden?: boolean }
        | undefined;
      const baseJob = salary?.hidden
        ? {
            ...(job as Record<string, unknown>),
            salary: {
              currency: salary.currency ?? "BDT",
              hidden: true,
            },
          }
        : (job as Record<string, unknown>);

      return savedIdSet
        ? { ...baseJob, isSaved: savedIdSet.has(String(job._id)) }
        : baseJob;
    });
  }

  return {
    ...company,
    openJobCount,
    openJobs,
  };
};

const getApprovedCompanies = async (query: Record<string, unknown>) => {
  const { page, limit, skip } = parsePagination(query);
  const rawSearch = sanitizeSearchQuery(query.search);

  const filter: Record<string, unknown> = {
    verifyStatus: VerifyStatus.APPROVED,
  };

  if (rawSearch) {
    const safeRegex = new RegExp(escapeRegex(rawSearch), "i");
    filter.$or = [
      { name: safeRegex },
      { industry: safeRegex },
      { location: safeRegex },
    ];
  }

  const [companies, total] = await Promise.all([
    Company.find(filter)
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

const getCompanyMembers = async (userId: string) => {
  const activeMembership = await Membership.findOne({
    userId,
    status: MembershipStatus.ACTIVE,
  }).lean();

  const companyId = activeMembership
    ? activeMembership.companyId
    : (await Company.findOne({ ownerId: userId }).select("_id").lean())?._id;

  if (!companyId) {
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  const members = await Membership.find({ companyId })
    .populate("userId", "name email username avatar role")
    .populate("invitedBy", "name email")
    .sort({ role: 1, createdAt: 1 })
    .lean();

  return members;
};

const inviteMember = async (
  companyId: string,
  ownerUserId: string,
  payload: { email: string; role?: CompanyRole }
) => {
  const company = await ensureOwnerAccess(companyId, ownerUserId);
  const normalizedEmail = payload.email.trim().toLowerCase();

  const targetUser = await User.findOne({
    email: normalizedEmail,
    isDeleted: false,
  })
    .select("name email username avatar role accountStatus")
    .lean();

  if (!targetUser) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "No registered account found with this email."
    );
  }

  if (targetUser._id.toString() === ownerUserId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "You cannot invite yourself to your own company."
    );
  }

  if (targetUser.role !== Role.EMPLOYER) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Only EMPLOYER accounts can be invited as company recruiters."
    );
  }

  const existingSameCompany = await Membership.findOne({
    companyId: company._id,
    userId: targetUser._id,
  }).lean();

  if (existingSameCompany) {
    throw new AppError(
      httpStatus.CONFLICT,
      existingSameCompany.status === MembershipStatus.ACTIVE
        ? "This user is already an active member of your company."
        : "An invitation has already been sent to this user."
    );
  }

  const [ownsOtherCompany, activeInOtherCompany] = await Promise.all([
    Company.exists({ ownerId: targetUser._id }),
    Membership.exists({
      userId: targetUser._id,
      status: MembershipStatus.ACTIVE,
    }),
  ]);

  if (ownsOtherCompany || activeInOtherCompany) {
    throw new AppError(
      httpStatus.CONFLICT,
      "This employer already belongs to another company."
    );
  }

  const membership = await Membership.create({
    companyId: company._id,
    userId: targetUser._id,
    role: payload.role ?? CompanyRole.RECRUITER,
    status: MembershipStatus.INVITED,
    invitedBy: ownerUserId,
  });

  await membership.populate([
    { path: "userId", select: "name email username avatar role" },
    { path: "invitedBy", select: "name email" },
  ]);

  await NotificationServices.createNotificationsForUsers([targetUser._id], {
    type: NotificationType.TEAM_INVITED,
    title: "Team Invitation Received",
    text: `You have been invited to join ${company.name} as a Recruiter.`,
    link: "/employer/team",
  });

  return membership;
};

const removeMember = async (
  companyId: string,
  memberId: string,
  ownerUserId: string
) => {
  const company = await ensureOwnerAccess(companyId, ownerUserId);

  const membership = await Membership.findOne({
    _id: memberId,
    companyId: company._id,
  });

  if (!membership) {
    throw new AppError(httpStatus.NOT_FOUND, "Team member not found.");
  }

  if (
    membership.role === CompanyRole.OWNER ||
    membership.userId.toString() === ownerUserId
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Company owner cannot be removed."
    );
  }

  await Membership.deleteOne({ _id: membership._id });

  return null;
};

const getMyInvitations = async (userId: string) => {
  const invitations = await Membership.find({
    userId,
    status: MembershipStatus.INVITED,
  })
    .populate("companyId", "name slug logo industry location verifyStatus")
    .populate("invitedBy", "name email")
    .sort({ createdAt: -1 })
    .lean();

  return invitations;
};

const respondToInvitation = async (
  membershipId: string,
  userId: string,
  action: "ACCEPT" | "DECLINE"
) => {
  const membership = await Membership.findById(membershipId);

  if (!membership) {
    throw new AppError(httpStatus.NOT_FOUND, "Invitation not found.");
  }

  if (membership.userId.toString() !== userId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to respond to this invitation."
    );
  }

  if (membership.status !== MembershipStatus.INVITED) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "This invitation has already been processed."
    );
  }

  if (action === "DECLINE") {
    await Membership.deleteOne({ _id: membership._id });
    return { status: "DECLINED" as const };
  }

  const [ownsCompany, activeElsewhere] = await Promise.all([
    Company.exists({ ownerId: userId }),
    Membership.exists({
      userId,
      status: MembershipStatus.ACTIVE,
      _id: { $ne: membership._id },
    }),
  ]);

  if (ownsCompany || activeElsewhere) {
    throw new AppError(
      httpStatus.CONFLICT,
      "You already belong to an active company."
    );
  }

  membership.status = MembershipStatus.ACTIVE;
  membership.joinedAt = new Date();
  await membership.save();

  await membership.populate([
    {
      path: "companyId",
      select: "name slug logo industry location verifyStatus",
    },
    { path: "invitedBy", select: "name email" },
  ]);

  return membership;
};

export const CompanyServices = {
  createCompany,
  getMyCompany,
  updateCompany,
  getCompanyBySlug,
  getApprovedCompanies,
  getCompanyMembers,
  inviteMember,
  removeMember,
  getMyInvitations,
  respondToInvitation,
};
