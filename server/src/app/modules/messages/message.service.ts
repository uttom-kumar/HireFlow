import httpStatus from "http-status-codes";
import mongoose from "mongoose";
import { emitToUser } from "../../config/socket";
import AppError from "../../errorHelpers/appError";
import { buildMeta, parsePagination } from "../../utility/queryHelper";
import { ApplicationStage } from "../applications/application.interface";
import { Application } from "../applications/application.model";
import { Company } from "../companies/company.model";
import { MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { Job } from "../jobs/job.model";
import { NotificationType } from "../notifications/notification.interface";
import { NotificationServices } from "../notifications/notification.service";
import { Role } from "../users/user.interface";
import { User } from "../users/user.model";
import { Message } from "./message.model";
import { SendMessageInput } from "./message.validation";

interface ApplicationChatContext {
  _id: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  stage: ApplicationStage;
}

const verifyApplicationChatAccess = async (
  applicationId: string,
  userId: string,
  role: string
): Promise<ApplicationChatContext> => {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid application id.");
  }

  const application = await Application.findById(applicationId)
    .select("_id jobId candidateId companyId stage")
    .lean();

  if (!application) {
    throw new AppError(httpStatus.NOT_FOUND, "Application not found.");
  }

  if (role === Role.CANDIDATE) {
    if (application.candidateId.toString() !== userId) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "You are not permitted to access messages for this application."
      );
    }
    return application;
  }

  if (role === Role.EMPLOYER) {
    const companyId = application.companyId.toString();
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
        "You are not permitted to access messages for this company."
      );
    }

    return application;
  }

  throw new AppError(
    httpStatus.FORBIDDEN,
    "You are not permitted to access application chat."
  );
};

const getCompanyParticipantIds = async (
  companyId: string
): Promise<string[]> => {
  const [memberships, company] = await Promise.all([
    Membership.find({
      companyId,
      status: MembershipStatus.ACTIVE,
    })
      .select("userId")
      .lean(),
    Company.findById(companyId).select("ownerId").lean(),
  ]);

  const ids = new Set<string>();
  for (const membership of memberships) {
    ids.add(membership.userId.toString());
  }
  if (company?.ownerId) {
    ids.add(company.ownerId.toString());
  }
  return Array.from(ids);
};

const getApplicationMessages = async (
  applicationId: string,
  userId: string,
  role: string,
  query: Record<string, unknown>
) => {
  await verifyApplicationChatAccess(applicationId, userId, role);

  const { page, limit, skip } = parsePagination({ limit: 50, ...query });
  const filter = { applicationId };

  const [messages, total] = await Promise.all([
    Message.find(filter)
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .populate("senderId", "name avatar role")
      .lean(),
    Message.countDocuments(filter),
  ]);

  return {
    messages,
    meta: buildMeta(page, limit, total),
  };
};

const sendApplicationMessage = async (
  applicationId: string,
  userId: string,
  role: string,
  payload: SendMessageInput
) => {
  const application = await verifyApplicationChatAccess(
    applicationId,
    userId,
    role
  );

  if (application.stage === ApplicationStage.WITHDRAWN) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Cannot send messages on a withdrawn application."
    );
  }

  const senderRole =
    role === Role.CANDIDATE ? Role.CANDIDATE : Role.EMPLOYER;

  const created = await Message.create({
    applicationId: application._id,
    senderId: userId,
    senderRole,
    text: payload.text,
  });

  const populatedMessage = await Message.findById(created._id)
    .populate("senderId", "name avatar role")
    .lean();

  const candidateId = application.candidateId.toString();
  const companyMemberIds = await getCompanyParticipantIds(
    application.companyId.toString()
  );

  const participantIds = Array.from(
    new Set([candidateId, ...companyMemberIds])
  );

  for (const participantId of participantIds) {
    emitToUser(participantId, "message:new", {
      applicationId,
      message: populatedMessage,
    });
  }

  const [sender, job] = await Promise.all([
    User.findById(userId).select("name").lean(),
    Job.findById(application.jobId).select("title").lean(),
  ]);

  const senderName = sender?.name ?? (senderRole === Role.CANDIDATE ? "Candidate" : "Recruiter");
  const jobTitle = job?.title ?? "your application";
  const previewText = payload.text.slice(0, 140);

  if (senderRole === Role.CANDIDATE) {
    const employerRecipients = companyMemberIds.filter((id) => id !== userId);
    if (employerRecipients.length > 0) {
      await NotificationServices.createNotificationsForUsers(
        employerRecipients,
        {
          type: NotificationType.MESSAGE_RECEIVED,
          title: `New message from ${senderName}`,
          text: `${jobTitle}: "${previewText}"`,
          link: `/employer/jobs/${application.jobId.toString()}/applicants`,
        }
      );
    }
  } else if (candidateId !== userId) {
    await NotificationServices.createNotificationsForUsers([candidateId], {
      type: NotificationType.MESSAGE_RECEIVED,
      title: `New message from ${senderName}`,
      text: `${jobTitle}: "${previewText}"`,
      link: "/candidate/applications",
    });
  }

  return populatedMessage;
};

const markApplicationMessagesRead = async (
  applicationId: string,
  userId: string,
  role: string
) => {
  const application = await verifyApplicationChatAccess(
    applicationId,
    userId,
    role
  );

  const readAt = new Date();
  const result = await Message.updateMany(
    {
      applicationId: application._id,
      senderId: { $ne: userId },
      readAt: null,
    },
    { $set: { readAt } }
  );

  const modifiedCount = result.modifiedCount ?? 0;
  if (modifiedCount > 0) {
    const companyMemberIds = await getCompanyParticipantIds(
      application.companyId.toString()
    );
    const participantIds = Array.from(
      new Set([application.candidateId.toString(), ...companyMemberIds])
    );

    for (const participantId of participantIds) {
      emitToUser(participantId, "message:read", {
        applicationId,
        readBy: userId,
        readAt: readAt.toISOString(),
      });
    }
  }

  return {
    modifiedCount,
    readAt,
  };
};

export const MessageServices = {
  getApplicationMessages,
  sendApplicationMessage,
  markApplicationMessagesRead,
};
