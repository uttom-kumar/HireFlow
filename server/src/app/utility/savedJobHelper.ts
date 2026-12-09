import mongoose, { Types } from "mongoose";
import { Role } from "../modules/users/user.interface";

export const getSavedJobIdSet = async (
  userId: string | undefined,
  userRole: string | undefined,
  jobIds: Array<Types.ObjectId | string>
): Promise<Set<string> | null> => {
  if (!userId || userRole !== Role.CANDIDATE) {
    return null;
  }

  const savedSet = new Set<string>();
  if (jobIds.length === 0) {
    return savedSet;
  }

  const SavedJobModel = mongoose.models.SavedJob;
  if (!SavedJobModel) {
    return savedSet;
  }

  const savedDocs = (await SavedJobModel.find({
    userId,
    jobId: { $in: jobIds },
  })
    .select("jobId")
    .lean()) as Array<{ jobId: Types.ObjectId }>;

  for (const doc of savedDocs) {
    savedSet.add(doc.jobId.toString());
  }

  return savedSet;
};
