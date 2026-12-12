import { envVars } from "../../config/env";
import { sendHtmlEmail } from "../../utility/EmailSend";
import { CandidateProfile } from "../candidates/candidate.model";
import { JobAlertLog } from "../candidates/jobAlertLog.model";
import { VerifyStatus } from "../companies/company.interface";
import { AccountStatus, Role } from "../users/user.interface";
import { User } from "../users/user.model";
import { JobModerationStatus, JobStatus } from "./job.interface";
import { Job } from "./job.model";
import {
  buildJobAlertEmailHtml,
  doesJobMatchAlert,
} from "./jobAlert.utils";

interface PopulatedCompanySummary {
  _id: unknown;
  name?: string;
  verifyStatus?: VerifyStatus;
}

const notifyMatchingCandidatesForPublishedJob = async (
  jobId: string
): Promise<{ sentCount: number }> => {
  try {
    const job = await Job.findById(jobId)
      .populate("companyId", "name verifyStatus")
      .lean();

    if (
      !job ||
      job.status !== JobStatus.PUBLISHED ||
      job.moderationStatus === JobModerationStatus.HIDDEN ||
      new Date(job.deadline) <= new Date() ||
      !job.skills?.length
    ) {
      return { sentCount: 0 };
    }

    const company = job.companyId as unknown as PopulatedCompanySummary | null;
    if (!company || company.verifyStatus !== VerifyStatus.APPROVED) {
      return { sentCount: 0 };
    }

    const profiles = await CandidateProfile.find({ "jobAlert.enabled": true })
      .select("userId skills jobAlert")
      .lean();

    if (profiles.length === 0) {
      return { sentCount: 0 };
    }

    const matchedByUserId = new Map<string, string[]>();
    for (const profile of profiles) {
      const result = doesJobMatchAlert(job, profile);
      if (result.matched) {
        matchedByUserId.set(profile.userId.toString(), result.matchedSkills);
      }
    }

    if (matchedByUserId.size === 0) {
      return { sentCount: 0 };
    }

    const candidateUsers = await User.find({
      _id: { $in: Array.from(matchedByUserId.keys()) },
      role: Role.CANDIDATE,
      isDeleted: false,
      isBanned: false,
      accountStatus: AccountStatus.ACTIVE,
    })
      .select("name email")
      .lean();

    if (candidateUsers.length === 0) {
      return { sentCount: 0 };
    }

    const existingLogs = await JobAlertLog.find({
      jobId: job._id,
      userId: { $in: candidateUsers.map((u) => u._id) },
    })
      .select("userId")
      .lean();

    const alreadySentSet = new Set(
      existingLogs.map((log) => log.userId.toString())
    );

    const recipients = candidateUsers.filter(
      (u) => !alreadySentSet.has(u._id.toString())
    );

    if (recipients.length === 0) {
      return { sentCount: 0 };
    }

    const frontendBase = envVars.FRONTEND_URL.replace(/\/+$/, "");
    const jobUrl = `${frontendBase}/jobs/${job._id.toString()}`;
    const companyName = company.name ?? "HireFlow Employer";
    const subject = `New Job Match: ${job.title} at ${companyName}`;

    let sentCount = 0;

    await Promise.allSettled(
      recipients.map(async (recipient) => {
        const matchedSkills =
          matchedByUserId.get(recipient._id.toString()) ?? [];
        const html = buildJobAlertEmailHtml({
          candidateName: recipient.name,
          job,
          companyName,
          matchedSkills,
          jobUrl,
        });

        await sendHtmlEmail({
          to: recipient.email,
          subject,
          html,
        });

        try {
          await JobAlertLog.create({
            jobId: job._id,
            userId: recipient._id,
            sentAt: new Date(),
          });
        } catch {
          // Ignore duplicate key races cleanly
        }

        sentCount += 1;
      })
    );

    return { sentCount };
  } catch (error) {
    // Alert emails must never break job publish
    // eslint-disable-next-line no-console
    console.error("Failed to process job alert emails:", error);
    return { sentCount: 0 };
  }
};

export const JobAlertServices = {
  notifyMatchingCandidatesForPublishedJob,
};
