import httpStatus from "http-status-codes";
import mongoose from "mongoose";
import {
  deletePrivatePdfFromCloudinary,
  getSignedPrivatePdfUrl,
  uploadPrivatePdfToCloudinary,
} from "../../config/cloudinary.config";
import AppError from "../../errorHelpers/appError";
import { ICandidateProfile } from "./candidate.interface";
import { CandidateProfile } from "./candidate.model";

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

  if (existingProfile?.resumePublicId) {
    const ApplicationModel = mongoose.models.Application;
    const isUsedInApplication = ApplicationModel
      ? Boolean(
          await ApplicationModel.exists({
            candidateId: userId,
            resumePublicId: existingProfile.resumePublicId,
          })
        )
      : false;

    if (!isUsedInApplication) {
      await deletePrivatePdfFromCloudinary(existingProfile.resumePublicId);
    }
  }

  return {
    hasResume: true,
    updatedAt: updatedProfile?.updatedAt,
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

export const CandidateServices = {
  getMyProfile,
  upsertMyProfile,
  uploadResume,
  getMyResumeSignedUrl,
};
