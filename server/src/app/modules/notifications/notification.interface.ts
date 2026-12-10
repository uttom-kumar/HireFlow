import { Types } from "mongoose";

export enum NotificationType {
  APPLICATION_RECEIVED = "APPLICATION_RECEIVED",
  STAGE_CHANGED = "STAGE_CHANGED",
  COMPANY_VERIFIED = "COMPANY_VERIFIED",
  JOB_MODERATED = "JOB_MODERATED",
  TEAM_INVITED = "TEAM_INVITED",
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
