import { model, Schema } from "mongoose";
import {
  AuditAction,
  AuditTargetType,
  IAuditLog,
} from "./auditLog.interface";

const auditLogMetadataSchema = new Schema(
  {
    previousStatus: { type: String, trim: true },
    nextStatus: { type: String, trim: true },
  },
  { _id: false }
);

const auditLogSchema = new Schema<IAuditLog>(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      enum: Object.values(AuditAction),
      required: true,
    },
    targetType: {
      type: String,
      enum: Object.values(AuditTargetType),
      required: true,
    },
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    targetLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    reason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    metadata: {
      type: auditLogMetadataSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

export const AuditLog = model<IAuditLog>("AuditLog", auditLogSchema);
