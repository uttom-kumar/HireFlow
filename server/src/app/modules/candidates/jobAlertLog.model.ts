import { model, Schema, Types } from "mongoose";

export interface IJobAlertLog {
  _id?: Types.ObjectId;
  jobId: Types.ObjectId;
  userId: Types.ObjectId;
  sentAt: Date;
}

const jobAlertLogSchema = new Schema<IJobAlertLog>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

jobAlertLogSchema.index({ jobId: 1, userId: 1 }, { unique: true });

export const JobAlertLog = model<IJobAlertLog>(
  "JobAlertLog",
  jobAlertLogSchema
);
