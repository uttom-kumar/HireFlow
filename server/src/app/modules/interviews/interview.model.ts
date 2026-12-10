import { model, Schema } from "mongoose";
import {
  IInterview,
  InterviewMode,
  InterviewStatus,
} from "./interview.interface";

const interviewSchema = new Schema<IInterview>(
  {
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    companyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    mode: {
      type: String,
      enum: Object.values(InterviewMode),
      required: true,
    },
    link: {
      type: String,
      default: "",
      trim: true,
    },
    location: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(InterviewStatus),
      default: InterviewStatus.SCHEDULED,
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

interviewSchema.index({ applicationId: 1, scheduledAt: -1 });
interviewSchema.index({ candidateId: 1, scheduledAt: 1 });
interviewSchema.index({ companyId: 1, scheduledAt: 1 });

export const Interview = model<IInterview>("Interview", interviewSchema);
