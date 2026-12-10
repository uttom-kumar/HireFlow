import { Types } from "mongoose";

export enum Role {
  CANDIDATE = "CANDIDATE",
  EMPLOYER = "EMPLOYER",
  SUPER_ADMIN = "SUPER_ADMIN",
}

export enum AccountStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  BLOCKED = "BLOCKED",
}

export interface IUser {
  _id?: Types.ObjectId;
  name: string;
  slug: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
  avatar?: string;
  avatarPublicId?: string;
  coverImage?: string;
  coverImagePublicId?: string;
  bio?: string;
  role: Role;

  accountStatus: AccountStatus;

  isEmailVerified?: boolean;
  isDeleted?: boolean;
  isBanned?: boolean;
  lastLoginAt?: Date;
}