export type Role = "CANDIDATE" | "EMPLOYER" | "SUPER_ADMIN";

export type RegisterRole = Exclude<Role, "SUPER_ADMIN">;

export type AccountStatus = "ACTIVE" | "INACTIVE" | "BLOCKED";

export interface IUser {
  _id: string;
  name: string;
  slug: string;
  username: string;
  email: string;
  phone?: string;
  avatar?: string;
  coverImage?: string;
  bio?: string;
  role: Role;
  accountStatus: AccountStatus;
  isEmailVerified?: boolean;
  isDeleted?: boolean;
  isBanned?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterRequest {
  name: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
  role?: RegisterRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  email: string;
  accessToken: string;
  refreshToken: string;
  user: IUser;
}

export interface SendOtpRequest {
  email: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: number;
}

export interface VerifyOtpResponse {
  verified: boolean;
  resetToken: string;
}

export interface ResetPasswordRequest {
  email: string;
  resetToken: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface UpdateProfileRequest {
  name?: string;
  username?: string;
  phone?: string;
  bio?: string;
}
