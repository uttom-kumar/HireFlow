import { Types } from "mongoose";

export enum SubscriptionPlan {
  FREE = "FREE",
  PRO = "PRO",
}

export enum SubscriptionStatus {
  ACTIVE = "ACTIVE",
  EXPIRED = "EXPIRED",
  CANCELLED = "CANCELLED",
  PAST_DUE = "PAST_DUE",
}

export interface ISubscription {
  _id?: Types.ObjectId;
  companyId: Types.ObjectId;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  jobLimit: number;
  expiresAt?: Date | null;
  providerRef?: string;
  updatedBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}
