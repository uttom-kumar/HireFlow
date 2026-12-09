import { Types } from "mongoose";

export enum Role {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  USER = "USER",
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
  coverImage?: string;
  bio?: string;
  role: Role;

  accountStatus: AccountStatus;

  isEmailVerified?: boolean;
  isDeleted?: boolean;
  isBanned?: boolean;
  lastLoginAt?: Date;
}