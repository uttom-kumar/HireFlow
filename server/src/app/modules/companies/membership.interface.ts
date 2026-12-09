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
  createdAt?: Date;
  updatedAt?: Date;
}
