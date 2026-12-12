import { Types } from "mongoose";

export enum NotificationType {
  APPLICATION_RECEIVED = "APPLICATION_RECEIVED",
  STAGE_CHANGED = "STAGE_CHANGED",
  COMPANY_VERIFIED = "COMPANY_VERIFIED",
  JOB_MODERATED = "JOB_MODERATED",
  TEAM_INVITED = "TEAM_INVITED",
  INTERVIEW_SCHEDULED = "INTERVIEW_SCHEDULED",
  INTERVIEW_RESCHEDULED = "INTERVIEW_RESCHEDULED",
  INTERVIEW_CANCELLED = "INTERVIEW_CANCELLED",
  MESSAGE_RECEIVED = "MESSAGE_RECEIVED",
}

export interface INotification {
  _id?: Types.ObjectId;
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  text: string;
  link?: string;
  isRead: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPushSubscription {
  _id?: Types.ObjectId;
  userId: Types.ObjectId;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
