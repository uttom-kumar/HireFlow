import httpStatus from "http-status-codes";
import mongoose, { Types } from "mongoose";
import { getSignedPrivatePdfUrl } from "../../config/cloudinary.config";
import AppError from "../../errorHelpers/appError";
import { buildMeta, parsePagination } from "../../utility/queryHelper";
import { CandidateProfile } from "../candidates/candidate.model";
import { VerifyStatus } from "../companies/company.interface";
import { Company } from "../companies/company.model";
import { MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { JobModerationStatus, JobStatus } from "../jobs/job.interface";
import { Job } from "../jobs/job.model";
import { calculateMatch } from "../jobs/match.utils";
import { NotificationType } from "../notifications/notification.interface";
import { NotificationServices } from "../notifications/notification.service";
import { User } from "../users/user.model";
import { ApplicationStage, IApplication } from "./application.interface";
import { Application } from "./application.model";
import { SavedJob } from "./savedJob.model";

const ALLOWED_STAGE_TRANSITIONS: Record<ApplicationStage, ApplicationStage[]> =
  {
    [ApplicationStage.APPLIED]: [
      ApplicationStage.SCREENING,
      ApplicationStage.REJECTED,
    ],
    [ApplicationStage.SCREENING]: [
      ApplicationStage.INTERVIEW,
      ApplicationStage.REJECTED,
    ],
    [ApplicationStage.INTERVIEW]: [
      ApplicationStage.OFFER,
      ApplicationStage.REJECTED,
    ],
    [ApplicationStage.OFFER]: [
      ApplicationStage.HIRED,
      ApplicationStage.REJECTED,
    ],
    [ApplicationStage.HIRED]: [],
    [ApplicationStage.REJECTED]: [],
    [ApplicationStage.WITHDRAWN]: [],
  };

const TERMINAL_WITHDRAW_BLOCKED = [
  ApplicationStage.HIRED,
  ApplicationStage.REJECTED,
  ApplicationStage.WITHDRAWN,
];

const sanitizeCandidateApplication = (
  application: Partial<IApplication> & Record<string, unknown>
) => {
  const {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    resumeUrl,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    resumePublicId,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    notes,
    ...safeData
  } = application;

  return safeData;
};

const verifyCompanyMembership = async (companyId: string, userId: string) => {
  const isMember = await Membership.exists({
    companyId,
    userId,
    status: MembershipStatus.ACTIVE,
  });

  if (!isMember) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to access this company's applications."
    );
  }
};

const parseStageFilter = (stageParam: unknown): ApplicationStage | undefined => {
  if (typeof stageParam !== "string" || !stageParam.trim()) {
    return undefined;
  }

  const normalized = stageParam.trim().toUpperCase() as ApplicationStage;
  if (!Object.values(ApplicationStage).includes(normalized)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid stage filter.");
  }

  return normalized;
};

const parseApplicationsSort = (sortParam: unknown): Record<string, 1 | -1> => {
  if (typeof sortParam !== "string" || !sortParam.trim()) {
    return { createdAt: -1 };
  }

  const normalized = sortParam.trim();
  if (normalized === "newest") {
    return { createdAt: -1 };
  }
  if (normalized === "matchScore") {
    return { matchScore: -1, createdAt: -1 };
  }

  throw new AppError(
    httpStatus.BAD_REQUEST,
    "Invalid sort filter. Allowed values are newest or matchScore."
  );
};

const applyToJob = async (
  jobId: string,
  candidateId: string,
  payload: { coverLetter?: string }
) => {
  const profile = await CandidateProfile.findOne({ userId: candidateId })
    .select("+resumePublicId +resumeUrl")
    .lean();

  if (!profile?.resumePublicId || !profile?.resumeUrl) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Please upload your CV before applying to a job."
    );
  }

  const job = await Job.findById(jobId).lean();
  if (!job || job.moderationStatus === JobModerationStatus.HIDDEN) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  if (job.status !== JobStatus.PUBLISHED) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "You can only apply to published jobs."
    );
  }

  if (job.deadline <= new Date()) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "The application deadline for this job has passed."
    );
  }

  const company = await Company.findById(job.companyId).lean();
  if (!company || company.verifyStatus !== VerifyStatus.APPROVED) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Cannot apply to a job from an unapproved company."
    );
  }

  const alreadyApplied = await Application.exists({ jobId, candidateId });
  if (alreadyApplied) {
    throw new AppError(
      httpStatus.CONFLICT,
      "You have already applied to this job."
    );
  }

  const matchResult = calculateMatch(job, profile);
  const matchDetails = {
    version: matchResult.breakdown.version,
    skillScore: matchResult.breakdown.skillScore,
    experienceScore: matchResult.breakdown.experienceScore,
    matchedSkills: matchResult.matchedSkills,
    missingSkills: matchResult.missingSkills,
    experienceMatched: matchResult.breakdown.experienceMatched,
    candidateYears: matchResult.breakdown.candidateYears,
    candidateStep: matchResult.breakdown.candidateStep,
    requiredStep: matchResult.breakdown.requiredStep,
    requiredLevel: matchResult.breakdown.requiredLevel,
  };

  try {
    const application = await Application.create({
      jobId: job._id,
      candidateId: new Types.ObjectId(candidateId),
      companyId: job.companyId,
      resumeUrl: profile.resumeUrl,
      resumePublicId: profile.resumePublicId,
      coverLetter: payload.coverLetter ?? "",
      stage: ApplicationStage.APPLIED,
      matchScore: matchResult.score,
      matchDetails,
      history: [
        {
          stage: ApplicationStage.APPLIED,
          by: new Types.ObjectId(candidateId),
          note: "Application submitted",
          at: new Date(),
        },
      ],
    });

    const candidate = await User.findById(candidateId).select("name").lean();
    const applicantName = candidate?.name || "A candidate";

    await NotificationServices.notifyCompanyMembers(
      job.companyId,
      [company.ownerId, job.createdBy],
      {
        type: NotificationType.APPLICATION_RECEIVED,
        title: "New Job Application",
        text: `${applicantName} applied for ${job.title}.`,
        link: `/employer/jobs/${job._id}/applicants`,
      }
    );

    return sanitizeCandidateApplication(
      application.toObject() as unknown as Record<string, unknown>
    );
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new AppError(
        httpStatus.CONFLICT,
        "You have already applied to this job."
      );
    }
    throw error;
  }
};

const getMyApplications = async (
  candidateId: string,
  query: Record<string, unknown>
) => {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = { candidateId };

  const stage = parseStageFilter(query.stage);
  if (stage) {
    filter.stage = stage;
  }

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate("jobId", "title type workMode location status deadline")
      .populate("companyId", "name slug logo location")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    applications,
    meta: buildMeta(page, limit, total),
  };
};

const withdrawApplication = async (
  applicationId: string,
  candidateId: string
) => {
  const application = await Application.findById(applicationId);

  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  if (application.candidateId.toString() !== candidateId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to withdraw this application."
    );
  }

  if (TERMINAL_WITHDRAW_BLOCKED.includes(application.stage)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Cannot withdraw application in ${application.stage} stage.`
    );
  }

  application.stage = ApplicationStage.WITHDRAWN;
  application.history.push({
    stage: ApplicationStage.WITHDRAWN,
    by: new Types.ObjectId(candidateId),
    note: "Withdrawn by candidate",
    at: new Date(),
  });

  await application.save();

  const InterviewModel = mongoose.models.Interview;
  if (InterviewModel) {
    await InterviewModel.updateMany(
      { applicationId: application._id, status: "SCHEDULED" },
      {
        $set: {
          status: "CANCELLED",
          note: "Cancelled because candidate withdrew application",
        },
      }
    );
  }

  return sanitizeCandidateApplication(
    application.toObject() as unknown as Record<string, unknown>
  );
};

const getJobApplications = async (
  jobId: string,
  userId: string,
  query: Record<string, unknown>
) => {
  const job = await Job.findById(jobId).lean();
  if (!job || job.moderationStatus === JobModerationStatus.HIDDEN) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  await verifyCompanyMembership(job.companyId.toString(), userId);

  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = { jobId };

  const stage = parseStageFilter(query.stage);
  if (stage) {
    filter.stage = stage;
  }

  const sortOrder = parseApplicationsSort(query.sort);

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .select("+notes")
      .populate("candidateId", "name email avatar slug")
      .populate("notes.by", "name")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    applications,
    meta: buildMeta(page, limit, total),
  };
};

const getApplicationById = async (applicationId: string, userId: string) => {
  const application = await Application.findById(applicationId)
    .select("+notes")
    .populate("jobId", "title type workMode location status deadline")
    .populate("companyId", "name slug logo location")
    .populate("candidateId", "name email avatar slug")
    .populate("history.by", "name role")
    .populate("notes.by", "name")
    .lean();

  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  const candidateObj = application.candidateId as unknown as {
    _id: Types.ObjectId;
  };
  const companyObj = application.companyId as unknown as {
    _id: Types.ObjectId;
  };

  const isCandidateOwner = candidateObj._id.toString() === userId;
  const isCompanyMember = Boolean(
    await Membership.exists({
      companyId: companyObj._id,
      userId,
      status: MembershipStatus.ACTIVE,
    })
  );

  if (!isCandidateOwner && !isCompanyMember) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to view this application."
    );
  }

  if (!isCompanyMember) {
    return sanitizeCandidateApplication(
      application as unknown as Record<string, unknown>
    );
  }

  const candidateProfile = await CandidateProfile.findOne({
    userId: candidateObj._id,
  })
    .select("-resumePublicId -resumeUrl")
    .lean();

  return {
    ...application,
    candidateProfile: candidateProfile ?? null,
  };
};

const updateApplicationStage = async (
  applicationId: string,
  userId: string,
  payload: { stage: ApplicationStage; note?: string }
) => {
  const application = await Application.findById(applicationId);

  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  await verifyCompanyMembership(application.companyId.toString(), userId);

  const allowedNextStages = ALLOWED_STAGE_TRANSITIONS[application.stage] ?? [];
  if (!allowedNextStages.includes(payload.stage)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Invalid stage transition from ${application.stage} to ${payload.stage}.`
    );
  }

  application.stage = payload.stage;
  application.history.push({
    stage: payload.stage,
    by: new Types.ObjectId(userId),
    note: payload.note ?? "",
    at: new Date(),
  });

  await application.save();

  const job = await Job.findById(application.jobId).select("title").lean();
  const jobTitle = job?.title || "your job application";

  await NotificationServices.createNotificationsForUsers(
    [application.candidateId],
    {
      type: NotificationType.STAGE_CHANGED,
      title: "Application Stage Updated",
      text: `Your application for ${jobTitle} moved to ${payload.stage}.`,
      link: "/candidate/applications",
    }
  );

  return application;
};

const addApplicationNote = async (
  applicationId: string,
  userId: string,
  text: string
) => {
  const application = await Application.findById(applicationId).select(
    "+notes"
  );

  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  await verifyCompanyMembership(application.companyId.toString(), userId);

  application.notes.push({
    by: new Types.ObjectId(userId),
    text,
    at: new Date(),
  });

  await application.save();

  return application;
};

const getApplicationResumeSignedUrl = async (
  applicationId: string,
  userId: string
) => {
  const application = await Application.findById(applicationId)
    .select("+resumePublicId")
    .lean();

  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  const isCandidateOwner = application.candidateId.toString() === userId;
  const isCompanyMember = Boolean(
    await Membership.exists({
      companyId: application.companyId,
      userId,
      status: MembershipStatus.ACTIVE,
    })
  );

  if (!isCandidateOwner && !isCompanyMember) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to access this resume."
    );
  }

  if (!application.resumePublicId) {
    throw new AppError(httpStatus.NOT_FOUND, "Application resume not found.");
  }

  return getSignedPrivatePdfUrl(application.resumePublicId, 300);
};

const getSavedJobs = async (userId: string, query: Record<string, unknown>) => {
  const { page, limit, skip } = parsePagination(query);

  const excludedJobIds = await Job.find({
    $or: [
      { status: JobStatus.DRAFT },
      { moderationStatus: JobModerationStatus.HIDDEN },
    ],
  }).distinct("_id");
  const filter: Record<string, unknown> = { userId };
  if (excludedJobIds.length > 0) {
    filter.jobId = { $nin: excludedJobIds };
  }

  const [savedJobs, total] = await Promise.all([
    SavedJob.find(filter)
      .populate({
        path: "jobId",
        match: {
          status: { $ne: JobStatus.DRAFT },
          moderationStatus: { $ne: JobModerationStatus.HIDDEN },
        },
        select:
          "title type workMode location status deadline salary experienceLevel skills companyId",
        populate: {
          path: "companyId",
          select: "name slug logo location industry",
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SavedJob.countDocuments(filter),
  ]);

  const sanitizedSavedJobs = savedJobs
    .filter((item) => Boolean(item.jobId))
    .map((item) => {
      const jobDoc = item.jobId as unknown as Record<string, unknown> & {
        salary?: {
          min?: number;
          max?: number;
          currency?: string;
          hidden?: boolean;
        };
      };

      const safeSalary = jobDoc.salary?.hidden
        ? {
            currency: jobDoc.salary.currency ?? "BDT",
            hidden: true,
          }
        : jobDoc.salary;

      return {
        ...item,
        jobId: {
          ...jobDoc,
          ...(safeSalary !== undefined ? { salary: safeSalary } : {}),
          isSaved: true,
        },
      };
    });

  return {
    savedJobs: sanitizedSavedJobs,
    meta: buildMeta(page, limit, total),
  };
};

const saveJob = async (userId: string, jobId: string) => {
  const job = await Job.findById(jobId).lean();
  if (
    !job ||
    job.status === JobStatus.DRAFT ||
    job.moderationStatus === JobModerationStatus.HIDDEN
  ) {
    throw new AppError(httpStatus.NOT_FOUND, "Job not found.");
  }

  const existing = await SavedJob.exists({ userId, jobId });
  if (existing) {
    throw new AppError(httpStatus.CONFLICT, "Job is already saved.");
  }

  try {
    const saved = await SavedJob.create({ userId, jobId });
    return saved;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new AppError(httpStatus.CONFLICT, "Job is already saved.");
    }
    throw error;
  }
};

const unsaveJob = async (userId: string, jobId: string) => {
  const deleted = await SavedJob.findOneAndDelete({ userId, jobId });

  if (!deleted) {
    throw new AppError(httpStatus.NOT_FOUND, "Saved job not found.");
  }

  return null;
};

export const ApplicationServices = {
  applyToJob,
  getMyApplications,
  withdrawApplication,
  getJobApplications,
  getApplicationById,
  updateApplicationStage,
  addApplicationNote,
  getApplicationResumeSignedUrl,
  getSavedJobs,
  saveJob,
  unsaveJob,
};
