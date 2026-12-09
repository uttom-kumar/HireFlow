import { Types } from "mongoose";

export enum VerifyStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export interface ICompany {
  _id?: Types.ObjectId;
  name: string;
  slug: string;
  logo?: string;
  website?: string;
  industry?: string;
  size?: string;
  location?: string;
  about?: string;
  ownerId: Types.ObjectId;
  verifyStatus: VerifyStatus;
  rejectReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
