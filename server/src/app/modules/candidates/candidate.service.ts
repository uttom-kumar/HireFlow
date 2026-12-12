import httpStatus from "http-status-codes";
import mongoose from "mongoose";
import {
  deletePrivatePdfFromCloudinary,
  getSignedPrivatePdfUrl,
  uploadPrivatePdfToCloudinary,
} from "../../config/cloudinary.config";
import AppError from "../../errorHelpers/appError";
import { ICandidateJobAlert, ICandidateProfile } from "./candidate.interface";
import { CandidateProfile } from "./candidate.model";
import { UpdateJobAlertInput } from "./candidate.validation";

const DEFAULT_JOB_ALERT: ICandidateJobAlert = {
  enabled: false,
  skills: [],
  jobTypes: [],
  workModes: [],
  location: "",
  minSalary: null,
};

const normalizeJobAlertResponse = (
  jobAlert?: Partial<ICandidateJobAlert> | null,
  profileSkills?: string[]
) => {
  const normalized: ICandidateJobAlert = {
    enabled: Boolean(jobAlert?.enabled),
    skills: jobAlert?.skills ?? [],
    jobTypes: jobAlert?.jobTypes ?? [],
    workModes: jobAlert?.workModes ?? [],
    location: jobAlert?.location ?? "",
    minSalary: jobAlert?.minSalary ?? null,
  };

  return {
    ...normalized,
    profileSkills: profileSkills ?? [],
    effectiveSkills:
      normalized.skills.length > 0 ? normalized.skills : (profileSkills ?? []),
  };
};

const cleanupUnusedResume = async (userId: string, resumePublicId?: string) => {
  if (!resumePublicId) return;

  const ApplicationModel = mongoose.models.Application;
  const isUsedInApplication = ApplicationModel
    ? Boolean(
        await ApplicationModel.exists({
          candidateId: userId,
          resumePublicId,
        })
      )
    : false;

  if (!isUsedInApplication) {
    await deletePrivatePdfFromCloudinary(resumePublicId);
  }
};

const formatProfileResponse = (
  profile: ICandidateProfile & { resumePublicId?: string; resumeUrl?: string }
) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { resumePublicId, resumeUrl, ...safeProfile } = profile;

  return {
    ...safeProfile,
    hasResume: Boolean(resumePublicId),
  };
};

const getMyProfile = async (userId: string) => {
  const profile = await CandidateProfile.findOne({ userId })
    .select("+resumePublicId")
    .lean();

  if (!profile) {
    return {
      userId,
      headline: "",
      summary: "",
      skills: [],
      experience: [],
      education: [],
      location: "",
      expectedSalary: null,
      links: { github: "", linkedin: "", portfolio: "" },
      jobAlert: { ...DEFAULT_JOB_ALERT },
      hasResume: false,
    };
  }

  return formatProfileResponse(profile);
};

const upsertMyProfile = async (
  userId: string,
  payload: Partial<ICandidateProfile>
) => {
  const updateFields: Partial<ICandidateProfile> = {};

  if (payload.headline !== undefined) updateFields.headline = payload.headline;
  if (payload.summary !== undefined) updateFields.summary = payload.summary;
  if (payload.skills !== undefined) updateFields.skills = payload.skills;
  if (payload.experience !== undefined) {
    updateFields.experience = payload.experience;
  }
  if (payload.education !== undefined) {
    updateFields.education = payload.education;
  }
  if (payload.location !== undefined) updateFields.location = payload.location;
  if (payload.expectedSalary !== undefined) {
    updateFields.expectedSalary = payload.expectedSalary;
  }
  if (payload.links !== undefined) updateFields.links = payload.links;

  const profile = await CandidateProfile.findOneAndUpdate(
    { userId },
    { $set: updateFields },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
    .select("+resumePublicId")
    .lean();

  return formatProfileResponse(profile);
};

const uploadResume = async (userId: string, file?: Express.Multer.File) => {
  if (!file || !file.buffer) {
    throw new AppError(httpStatus.BAD_REQUEST, "Resume PDF file is required.");
  }

  const isPdfHeader = file.buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  if (!isPdfHeader) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Invalid PDF file. Please upload a valid PDF document."
    );
  }

  const existingProfile = await CandidateProfile.findOne({ userId })
    .select("+resumePublicId")
    .lean();

  const uploadResult = await uploadPrivatePdfToCloudinary(
    file.buffer,
    `resume-${userId}`
  );

  let updatedProfile;
  try {
    updatedProfile = await CandidateProfile.findOneAndUpdate(
      { userId },
      {
        $set: {
          resumePublicId: uploadResult.public_id,
          resumeUrl: uploadResult.secure_url,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();
  } catch (error) {
    await deletePrivatePdfFromCloudinary(uploadResult.public_id);
    throw error;
  }

  await cleanupUnusedResume(userId, existingProfile?.resumePublicId);

  return {
    hasResume: true,
    updatedAt: updatedProfile?.updatedAt,
  };
};

const deleteMyResume = async (userId: string) => {
  const profile = await CandidateProfile.findOne({ userId })
    .select("+resumePublicId")
    .lean();

  if (!profile?.resumePublicId) {
    throw new AppError(httpStatus.NOT_FOUND, "Resume not found.");
  }

  await CandidateProfile.updateOne(
    { userId },
    { $set: { resumePublicId: "", resumeUrl: "" } }
  );

  await cleanupUnusedResume(userId, profile.resumePublicId);

  return {
    hasResume: false,
  };
};

const getMyResumeSignedUrl = async (userId: string) => {
  const profile = await CandidateProfile.findOne({ userId })
    .select("+resumePublicId")
    .lean();

  if (!profile?.resumePublicId) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Resume not found. Please upload your CV first."
    );
  }

  return getSignedPrivatePdfUrl(profile.resumePublicId, 300);
};

const getMyJobAlert = async (userId: string) => {
  const profile = await CandidateProfile.findOne({ userId })
    .select("skills jobAlert")
    .lean();

  return normalizeJobAlertResponse(profile?.jobAlert, profile?.skills);
};

const updateMyJobAlert = async (
  userId: string,
  payload: UpdateJobAlertInput
) => {
  const existing = await CandidateProfile.findOne({ userId })
    .select("skills jobAlert")
    .lean();

  const nextAlert: ICandidateJobAlert = {
    enabled: payload.enabled,
    skills: payload.skills ?? existing?.jobAlert?.skills ?? [],
    jobTypes: payload.jobTypes ?? existing?.jobAlert?.jobTypes ?? [],
    workModes: payload.workModes ?? existing?.jobAlert?.workModes ?? [],
    location:
      payload.location !== undefined
        ? payload.location
        : (existing?.jobAlert?.location ?? ""),
    minSalary:
      payload.minSalary !== undefined
        ? payload.minSalary
        : (existing?.jobAlert?.minSalary ?? null),
  };

  const updated = await CandidateProfile.findOneAndUpdate(
    { userId },
    { $set: { jobAlert: nextAlert } },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  )
    .select("skills jobAlert")
    .lean();

  return normalizeJobAlertResponse(updated?.jobAlert, updated?.skills);
};

export const CandidateServices = {
  getMyProfile,
  upsertMyProfile,
  uploadResume,
  deleteMyResume,
  getMyResumeSignedUrl,
  getMyJobAlert,
  updateMyJobAlert,
};
