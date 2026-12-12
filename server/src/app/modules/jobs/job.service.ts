import httpStatus from "http-status-codes";
import mongoose from "mongoose";
import AppError from "../../errorHelpers/appError";
import {
  buildMeta,
  escapeRegex,
  parsePagination,
  sanitizeSearchQuery,
} from "../../utility/queryHelper";
import { getSavedJobIdSet } from "../../utility/savedJobHelper";
import { CandidateProfile } from "../candidates/candidate.model";
import { VerifyStatus } from "../companies/company.interface";
import { Company } from "../companies/company.model";
import { CompanyRole, MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import {
  IJob,
  JobModerationStatus,
  JobStatus,
  JobType,
  WorkMode,
} from "./job.interface";
import { Role } from "../users/user.interface";
import { PaymentServices } from "../payments/payment.service";
import { Job } from "./job.model";
import { JobAlertServices } from "./jobAlert.service";
import { JobView } from "./jobView.model";
import { calculateMatch } from "./match.utils";

const sanitizePublicJob = <T extends { salary?: IJob["salary"] }>(job: T): T => {
  if (!job.salary?.hidden) {
    return job;
  }

  return {
    ...job,
    salary: {
      currency: job.salary.currency ?? "BDT",
      hidden: true,
    },
  };
};

const getActiveMembership = async (userId: string, companyId?: string) => {
  if (companyId) {
    const membership = await Membership.findOne({
      userId,
      companyId,
      status: MembershipStatus.ACTIVE,
    }).lean();

    if (!membership) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "You are not permitted to manage this company's job."
      );
    }
    return membership;
  }

  const membership = await Membership.findOne({
    userId,
    status: MembershipStatus.ACTIVE,
  }).lean();

  if (!membership) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "No active company found. Create a company first."
    );
  }

  return membership;
};

const createJob = async (userId: string, payload: Partial<IJob>) => {
  const membership = await getActiveMembership(userId);

  const job = await Job.create({
    companyId: membership.companyId,
    createdBy: userId,
    title: payload.title,
    description: payload.description,
    skills: payload.skills ?? [],
    type: payload.type,
    workMode: payload.workMode,
    location: payload.location,
    salary: payload.salary,
    experienceLevel: payload.experienceLevel,
    openings: payload.openings ?? 1,
    status: JobStatus.DRAFT,
    deadline: payload.deadline,
  });

  return job;
};

const getMyCompanyJobs = async (
  userId: string,
  query: Record<string, unknown>
) => {
  const membership = await getActiveMembership(userId);
  const { page, limit, skip } = parsePagination(query);

  const filter: Record<string, unknown> = {
    companyId: membership.companyId,
  };

  if (typeof query.status === "string" && query.status.trim()) {
    const status = query.status.trim().toUpperCase() as JobStatus;
    if (!Object.values(JobStatus).includes(status)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid job status filter.");
    }
    filter.status = status;
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);

  return {
    jobs,
    meta: buildMeta(page, limit, total),
  };
};

const getPublicJobs = async (
  query: Record<string, unknown>,
  userId?: string,
  userRole?: string
) => {
  const { page, limit, skip } = parsePagination(query);

  const approvedCompanyIds = await Company.find({
    verifyStatus: VerifyStatus.APPROVED,
  }).distinct("_id");

  const filter: Record<string, unknown> = {
    companyId: { $in: approvedCompanyIds },
    status: JobStatus.PUBLISHED,
    moderationStatus: { $ne: JobModerationStatus.HIDDEN },
    deadline: { $gt: new Date() },
  };

  const search = sanitizeSearchQuery(query.search);
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { title: safeRegex },
      { description: safeRegex },
      { skills: safeRegex },
      { location: safeRegex },
    ];
  }

  if (typeof query.type === "string" && query.type.trim()) {
    const type = query.type.trim().toUpperCase() as JobType;
    if (!Object.values(JobType).includes(type)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid job type filter.");
    }
    filter.type = type;
  }

  if (typeof query.workMode === "string" && query.workMode.trim()) {
    const workMode = query.workMode.trim().toUpperCase() as WorkMode;
    if (!Object.values(WorkMode).includes(workMode)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid workMode filter.");
    }
    filter.workMode = workMode;
  }

  const location = sanitizeSearchQuery(query.location);
  if (location) {
    filter.location = new RegExp(escapeRegex(location), "i");
  }

  const rawSkills = sanitizeSearchQuery(query.skills);
  if (rawSkills) {
    const skillList = rawSkills
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (skillList.length > 0) {
      filter.skills = {
        $in: skillList.map((s) => new RegExp(`^${escapeRegex(s)}$`, "i")),
      };
    }
  }

  if (query.salaryMin !== undefined && query.salaryMin !== "") {
    const salaryMin = Number(query.salaryMin);
    if (!Number.isFinite(salaryMin) || salaryMin < 0) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid salaryMin filter.");
    }
    filter["salary.hidden"] = { $ne: true };
    filter.$and = [
      {
        $or: [
          { "salary.max": { $gte: salaryMin } },
          { "salary.min": { $gte: salaryMin } },
        ],
      },
    ];
  }

  const sortBy =
    typeof query.sort === "string" ? query.sort.trim().toLowerCase() : "newest";
  const sortOrder: Record<string, 1 | -1> =
    sortBy === "salary"
      ? { "salary.max": -1, createdAt: -1 }
      : { createdAt: -1 };

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .select("-createdBy")
      .populate("companyId", "name slug logo location industry")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);

  const savedIdSet = await getSavedJobIdSet(
    userId,
    userRole,
    jobs.map((job) => job._id)
  );

  return {
    jobs: jobs.map((job) => {
      const safe = sanitizePublicJob(job);
      return savedIdSet
        ? { ...safe, isSaved: savedIdSet.has(job._id.toString()) }
        : safe;
    }),
    meta: buildMeta(page, limit, total),
  };
};

const recordUniqueJobView = async (
  jobId: mongoose.Types.ObjectId,
  viewerKey?: string
): Promise<boolean> => {
  if (!viewerKey) return false;

  try {
    const result = await JobView.updateOne(
      { jobId, viewerKey },
      { $setOnInsert: { jobId, viewerKey } },
      { upsert: true }
    );
    return result.upsertedCount > 0;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return false;
    }
    throw error;
  }
};

const getJobById = async (
  jobId: string,
  userId?: string,
  viewerKey?: string,
  userRole?: string
) => {
  const job = await Job.findById(jobId)
    .populate("companyId", "name slug logo location industry verifyStatus")
    .lean();

  if (!job) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  const companyObj = job.companyId as unknown as {
    _id: mongoose.Types.ObjectId;
  };

  const isCompanyMember = userId
    ? Boolean(
        await Membership.exists({
          companyId: companyObj._id,
          userId,
          status: MembershipStatus.ACTIVE,
        })
      )
    : false;
  const isAdmin = userRole === Role.SUPER_ADMIN;

  if (
    job.moderationStatus === JobModerationStatus.HIDDEN &&
    !isCompanyMember &&
    !isAdmin
  ) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  const getViewerContext = async (): Promise<{
    hasApplied?: boolean;
    applicationStage?: string;
    isSaved?: boolean;
  } | null> => {
    if (!userId) return null;

    const ApplicationModel = mongoose.models.Application;
    const [existingApplication, savedIdSet] = await Promise.all([
      ApplicationModel
        ? (ApplicationModel.findOne({
            jobId: job._id,
            candidateId: userId,
          })
            .select("stage")
            .lean() as Promise<{ stage?: string } | null>)
        : Promise.resolve(null),
      getSavedJobIdSet(userId, userRole, [job._id]),
    ]);

    return {
      hasApplied: Boolean(existingApplication),
      ...(existingApplication?.stage
        ? { applicationStage: existingApplication.stage }
        : {}),
      ...(savedIdSet
        ? { isSaved: savedIdSet.has(job._id.toString()) }
        : {}),
    };
  };

  if (job.status === JobStatus.DRAFT) {
    if (!isCompanyMember && !isAdmin) {
      throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
    }
    const viewerContext = await getViewerContext();
    return viewerContext ? { ...job, ...viewerContext } : job;
  }

  if (job.status === JobStatus.PUBLISHED) {
    const [shouldIncrementView, viewerContext] = await Promise.all([
      isCompanyMember || isAdmin
        ? Promise.resolve(false)
        : recordUniqueJobView(job._id, viewerKey),
      getViewerContext(),
    ]);

    let resultJob = job;
    if (shouldIncrementView) {
      const updatedJob = await Job.findByIdAndUpdate(
        jobId,
        { $inc: { viewCount: 1 } },
        { new: true }
      )
        .populate("companyId", "name slug logo location industry verifyStatus")
        .lean();

      if (!updatedJob) {
        throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
      }
      resultJob = updatedJob;
    }

    const safeJob =
      isCompanyMember || isAdmin ? resultJob : sanitizePublicJob(resultJob);
    return viewerContext ? { ...safeJob, ...viewerContext } : safeJob;
  }

  const [safeJob, viewerContext] = await Promise.all([
    Promise.resolve(isCompanyMember || isAdmin ? job : sanitizePublicJob(job)),
    getViewerContext(),
  ]);

  return viewerContext ? { ...safeJob, ...viewerContext } : safeJob;
};

const updateJob = async (
  jobId: string,
  userId: string,
  payload: Partial<IJob>
) => {
  const job = await Job.findById(jobId);

  if (!job) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  await getActiveMembership(userId, job.companyId.toString());

  if (payload.salary) {
    const mergedSalary = {
      min: payload.salary.min ?? job.salary?.min,
      max: payload.salary.max ?? job.salary?.max,
      currency: payload.salary.currency ?? job.salary?.currency ?? "BDT",
      hidden: payload.salary.hidden ?? job.salary?.hidden ?? false,
    };

    if (
      mergedSalary.min !== undefined &&
      mergedSalary.max !== undefined &&
      mergedSalary.min > mergedSalary.max
    ) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Minimum salary cannot exceed maximum salary."
      );
    }

    job.salary = mergedSalary;
  }

  if (payload.title !== undefined) job.title = payload.title;
  if (payload.description !== undefined) job.description = payload.description;
  if (payload.skills !== undefined) job.skills = payload.skills;
  if (payload.type !== undefined) job.type = payload.type;
  if (payload.workMode !== undefined) job.workMode = payload.workMode;
  if (payload.location !== undefined) job.location = payload.location;
  if (payload.experienceLevel !== undefined) {
    job.experienceLevel = payload.experienceLevel;
  }
  if (payload.openings !== undefined) job.openings = payload.openings;
  if (payload.deadline !== undefined) job.deadline = payload.deadline;

  await job.save();

  return job;
};

const updateJobStatus = async (
  jobId: string,
  userId: string,
  status: JobStatus.PUBLISHED | JobStatus.CLOSED
) => {
  const job = await Job.findById(jobId);

  if (!job) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  await getActiveMembership(userId, job.companyId.toString());

  if (status === JobStatus.PUBLISHED) {
    if (job.moderationStatus === JobModerationStatus.HIDDEN) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        job.moderationReason
          ? `This job cannot be published because it was hidden by admin moderation: ${job.moderationReason}`
          : "This job cannot be published because it was hidden by admin moderation."
      );
    }

    const company = await Company.findById(job.companyId).lean();
    if (!company || company.verifyStatus !== VerifyStatus.APPROVED) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Only approved companies can publish jobs."
      );
    }

    if (job.deadline <= new Date()) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Job deadline must be in the future to publish."
      );
    }

    if (job.status !== JobStatus.PUBLISHED) {
      await PaymentServices.enforceCompanyJobPublishLimit(job.companyId);
    }
  }

  const wasPublished = job.status === JobStatus.PUBLISHED;
  job.status = status;
  await job.save();

  if (!wasPublished && status === JobStatus.PUBLISHED) {
    await JobAlertServices.notifyMatchingCandidatesForPublishedJob(
      job._id.toString()
    );
  }

  return job;
};

const deleteJob = async (jobId: string, userId: string) => {
  const job = await Job.findById(jobId);

  if (!job) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  const isOwner = await Membership.exists({
    companyId: job.companyId,
    userId,
    role: CompanyRole.OWNER,
    status: MembershipStatus.ACTIVE,
  });

  if (!isOwner) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Only the company owner can delete a job."
    );
  }

  if (job.status !== JobStatus.DRAFT) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Only draft jobs can be deleted. Close published jobs instead."
    );
  }

  const ApplicationModel = mongoose.models.Application;
  if (ApplicationModel) {
    const hasApplications = await ApplicationModel.exists({ jobId: job._id });
    if (hasApplications) {
      throw new AppError(
        httpStatus.CONFLICT,
        "Cannot delete job with existing applications."
      );
    }
  }

  await Job.deleteOne({ _id: job._id });

  return null;
};

const getJobMatch = async (jobId: string, candidateId: string) => {
  const job = await Job.findById(jobId)
    .select("skills experienceLevel status moderationStatus")
    .lean();

  if (
    !job ||
    job.moderationStatus === JobModerationStatus.HIDDEN ||
    job.status === JobStatus.DRAFT
  ) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  const profile = await CandidateProfile.findOne({ userId: candidateId })
    .select("skills experience")
    .lean();

  return calculateMatch(job, profile);
};

export const JobServices = {
  createJob,
  getMyCompanyJobs,
  getPublicJobs,
  getJobById,
  getJobMatch,
  updateJob,
  updateJobStatus,
  deleteJob,
};
