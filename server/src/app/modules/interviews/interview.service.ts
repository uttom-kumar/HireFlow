import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import { ApplicationStage } from "../applications/application.interface";
import { Application } from "../applications/application.model";
import { Company } from "../companies/company.model";
import { MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { Job } from "../jobs/job.model";
import { NotificationType } from "../notifications/notification.interface";
import { NotificationServices } from "../notifications/notification.service";
import { Role } from "../users/user.interface";
import { InterviewMode, InterviewStatus } from "./interview.interface";
import { Interview } from "./interview.model";
import { isSafeHttpUrl } from "./interview.validation";

const verifyCompanyMemberAccess = async (companyId: string, userId: string) => {
  const [hasMembership, isOwner] = await Promise.all([
    Membership.exists({
      companyId,
      userId,
      status: MembershipStatus.ACTIVE,
    }),
    Company.exists({ _id: companyId, ownerId: userId }),
  ]);

  if (!hasMembership && !isOwner) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to manage interviews for this company."
    );
  }
};

const formatDateTimeForNotice = (date: Date): string =>
  date.toISOString().replace("T", " ").slice(0, 16) + " UTC";

const scheduleInterview = async (
  applicationId: string,
  userId: string,
  payload: {
    scheduledAt: Date;
    mode: InterviewMode;
    link?: string;
    location?: string;
    note?: string;
  }
) => {
  const application = await Application.findById(applicationId).lean();
  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  await verifyCompanyMemberAccess(application.companyId.toString(), userId);

  if (application.stage !== ApplicationStage.INTERVIEW) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Interviews can only be scheduled for applications in INTERVIEW stage."
    );
  }

  const existingScheduled = await Interview.exists({
    applicationId: application._id,
    status: InterviewStatus.SCHEDULED,
  });

  if (existingScheduled) {
    throw new AppError(
      httpStatus.CONFLICT,
      "An active scheduled interview already exists for this application. Reschedule or cancel it first."
    );
  }

  const scheduledAt = new Date(payload.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Interview date and time must be in the future."
    );
  }

  const interview = await Interview.create({
    applicationId: application._id,
    companyId: application.companyId,
    candidateId: application.candidateId,
    createdBy: new Types.ObjectId(userId),
    scheduledAt,
    mode: payload.mode,
    link: payload.mode === InterviewMode.ONLINE ? (payload.link ?? "") : "",
    location:
      payload.mode === InterviewMode.ONSITE ? (payload.location ?? "") : "",
    status: InterviewStatus.SCHEDULED,
    note: payload.note ?? "",
  });

  const job = await Job.findById(application.jobId).select("title").lean();
  const jobTitle = job?.title || "your application";

  await NotificationServices.createNotificationsForUsers(
    [application.candidateId],
    {
      type: NotificationType.INTERVIEW_SCHEDULED,
      title: "Interview Scheduled",
      text: `Your ${payload.mode} interview for ${jobTitle} is scheduled for ${formatDateTimeForNotice(scheduledAt)}.`,
      link: "/candidate/applications",
    }
  );

  return interview;
};

const getApplicationInterviews = async (
  applicationId: string,
  userId: string,
  userRole: string
) => {
  const application = await Application.findById(applicationId).lean();
  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  if (userRole === Role.CANDIDATE) {
    if (application.candidateId.toString() !== userId) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "You are not permitted to view interviews for this application."
      );
    }
  } else if (userRole === Role.EMPLOYER) {
    await verifyCompanyMemberAccess(application.companyId.toString(), userId);
  } else {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to access this resource."
    );
  }

  const interviews = await Interview.find({ applicationId: application._id })
    .populate("createdBy", "name email")
    .sort({ scheduledAt: -1 })
    .lean();

  return interviews;
};

const getMyInterviews = async (
  candidateId: string,
  query: Record<string, unknown>
) => {
  const filter: Record<string, unknown> = { candidateId };
  const upcomingOnly = query.upcoming === "true" || query.upcoming === true;

  if (upcomingOnly) {
    filter.status = InterviewStatus.SCHEDULED;
    filter.scheduledAt = { $gte: new Date() };
  } else if (typeof query.status === "string" && query.status.trim()) {
    const status = query.status.trim().toUpperCase() as InterviewStatus;
    if (!Object.values(InterviewStatus).includes(status)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Invalid interview status filter."
      );
    }
    filter.status = status;
  }

  const interviews = await Interview.find(filter)
    .populate({
      path: "applicationId",
      select: "stage jobId companyId",
      populate: [
        { path: "jobId", select: "title type workMode location" },
        { path: "companyId", select: "name slug logo location" },
      ],
    })
    .sort({ scheduledAt: upcomingOnly ? 1 : -1 })
    .lean();

  return interviews;
};

const rescheduleInterview = async (
  interviewId: string,
  userId: string,
  payload: {
    scheduledAt?: Date;
    mode?: InterviewMode;
    link?: string;
    location?: string;
    note?: string;
  }
) => {
  const interview = await Interview.findById(interviewId);
  if (!interview) {
    throw new AppError(httpStatus.NOT_FOUND, "Interview not found.");
  }

  await verifyCompanyMemberAccess(interview.companyId.toString(), userId);

  if (interview.status !== InterviewStatus.SCHEDULED) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Only scheduled interviews can be rescheduled."
    );
  }

  const application = await Application.findById(interview.applicationId)
    .select("stage jobId")
    .lean();

  if (!application || application.stage !== ApplicationStage.INTERVIEW) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Application must be in INTERVIEW stage to reschedule."
    );
  }

  const nextScheduledAt = payload.scheduledAt
    ? new Date(payload.scheduledAt)
    : interview.scheduledAt;

  if (
    Number.isNaN(nextScheduledAt.getTime()) ||
    nextScheduledAt <= new Date()
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Interview date and time must be in the future."
    );
  }

  const nextMode = payload.mode ?? interview.mode;
  const nextLink =
    payload.link !== undefined ? payload.link : (interview.link ?? "");
  const nextLocation =
    payload.location !== undefined
      ? payload.location
      : (interview.location ?? "");

  if (nextMode === InterviewMode.ONLINE) {
    if (!nextLink || !isSafeHttpUrl(nextLink)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "A valid http:// or https:// meeting link is required for ONLINE interviews."
      );
    }
    interview.link = nextLink;
    interview.location = "";
  } else {
    if (!nextLocation || nextLocation.trim().length < 2) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Office location is required for ONSITE interviews."
      );
    }
    interview.location = nextLocation;
    interview.link = "";
  }

  interview.scheduledAt = nextScheduledAt;
  interview.mode = nextMode;
  if (payload.note !== undefined) {
    interview.note = payload.note;
  }

  await interview.save();

  const job = await Job.findById(application.jobId).select("title").lean();
  const jobTitle = job?.title || "your application";

  await NotificationServices.createNotificationsForUsers(
    [interview.candidateId],
    {
      type: NotificationType.INTERVIEW_RESCHEDULED,
      title: "Interview Rescheduled",
      text: `Your ${nextMode} interview for ${jobTitle} has been updated to ${formatDateTimeForNotice(nextScheduledAt)}.`,
      link: "/candidate/applications",
    }
  );

  return interview;
};

const updateInterviewStatus = async (
  interviewId: string,
  userId: string,
  payload: {
    status: InterviewStatus.DONE | InterviewStatus.CANCELLED;
    note?: string;
  }
) => {
  const interview = await Interview.findById(interviewId);
  if (!interview) {
    throw new AppError(httpStatus.NOT_FOUND, "Interview not found.");
  }

  await verifyCompanyMemberAccess(interview.companyId.toString(), userId);

  if (interview.status !== InterviewStatus.SCHEDULED) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Interview is already ${interview.status}.`
    );
  }

  interview.status = payload.status;
  if (payload.note !== undefined) {
    interview.note = payload.note;
  }

  await interview.save();

  if (payload.status === InterviewStatus.CANCELLED) {
    const application = await Application.findById(interview.applicationId)
      .select("jobId")
      .lean();
    const job = application
      ? await Job.findById(application.jobId).select("title").lean()
      : null;
    const jobTitle = job?.title || "your application";

    await NotificationServices.createNotificationsForUsers(
      [interview.candidateId],
      {
        type: NotificationType.INTERVIEW_CANCELLED,
        title: "Interview Cancelled",
        text: `Your scheduled interview for ${jobTitle} was cancelled${payload.note ? `: ${payload.note}` : "."}`,
        link: "/candidate/applications",
      }
    );
  }

  return interview;
};

export const InterviewServices = {
  scheduleInterview,
  getApplicationInterviews,
  getMyInterviews,
  rescheduleInterview,
  updateInterviewStatus,
};
