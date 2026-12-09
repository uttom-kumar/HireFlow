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
    });
  } catch (error) {
    await Company.deleteOne({ _id: company._id });
    await cleanupUploadedLogo(logoFile);
    throw error;
  }

  return company;
};

const getMyCompany = async (userId: string) => {
  const membership = await Membership.findOne({
    userId,
    status: MembershipStatus.ACTIVE,
  }).lean();

  const company = membership
    ? await Company.findById(membership.companyId)
    : await Company.findOne({ ownerId: userId });

  if (!company) {
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  return company;
};

const updateCompany = async (
  companyId: string,
  userId: string,
  payload: Partial<ICompany>,
  logoFile?: Express.Multer.File
) => {
  const company = await Company.findById(companyId);

  if (!company) {
    await cleanupUploadedLogo(logoFile);
    throw new AppError(httpStatus.NOT_FOUND, "Company not found.");
  }

  const isOwnerMembership = await Membership.exists({
    companyId: company._id,
    userId,
    role: CompanyRole.OWNER,
    status: MembershipStatus.ACTIVE,
  });

  if (!isOwnerMembership && company.ownerId.toString() !== userId) {
    await cleanupUploadedLogo(logoFile);
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to update this company."
    );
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

export const CompanyServices = {
  createCompany,
  getMyCompany,
  updateCompany,
  getCompanyBySlug,
  getApprovedCompanies,
};
