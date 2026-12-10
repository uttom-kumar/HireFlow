import { Types } from "mongoose";

export enum CompanyRole {
  OWNER = "OWNER",
  RECRUITER = "RECRUITER",
}

export enum MembershipStatus {
  INVITED = "INVITED",
  ACTIVE = "ACTIVE",
}

export interface IMembership {
  _id?: Types.ObjectId;
  companyId: Types.ObjectId;
  userId: Types.ObjectId;
  role: CompanyRole;
  status: MembershipStatus;
  invitedBy?: Types.ObjectId;
  joinedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
