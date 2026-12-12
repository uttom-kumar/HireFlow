import { Types } from "mongoose";

export enum AuditAction {
  COMPANY_APPROVED = "COMPANY_APPROVED",
  COMPANY_REJECTED = "COMPANY_REJECTED",
  USER_BLOCKED = "USER_BLOCKED",
  USER_UNBLOCKED = "USER_UNBLOCKED",
  JOB_HIDDEN = "JOB_HIDDEN",
  JOB_RESTORED = "JOB_RESTORED",
}

export enum AuditTargetType {
  COMPANY = "COMPANY",
  USER = "USER",
  JOB = "JOB",
}

export interface IAuditLogMetadata {
  previousStatus?: string;
  nextStatus?: string;
}

export interface IAuditLog {
  _id?: Types.ObjectId;
  actorId: Types.ObjectId;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: Types.ObjectId;
  targetLabel: string;
  reason?: string;
  metadata?: IAuditLogMetadata;
  createdAt?: Date;
  updatedAt?: Date;
}
