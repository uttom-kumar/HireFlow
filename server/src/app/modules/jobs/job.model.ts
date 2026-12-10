import { model, Schema } from "mongoose";
import {
  IJob,
  JobModerationStatus,
  JobStatus,
  JobType,
  WorkMode,
} from "./job.interface";

const jobSalarySchema = new Schema(
  {
    min: { type: Number, min: 0 },
    max: { type: Number, min: 0 },
    currency: { type: String, default: "BDT", trim: true },
    hidden: { type: Boolean, default: false },
  },
  { _id: false }
);

const jobSchema = new Schema<IJob>(
  {
    companyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
      set: (skills: string[]) =>
        skills.map((skill) => skill.trim().toLowerCase()).filter(Boolean),
    },
    type: {
      type: String,
      enum: Object.values(JobType),
      required: true,
    },
    workMode: {
      type: String,
      enum: Object.values(WorkMode),
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    salary: {
      type: jobSalarySchema,
      default: () => ({ currency: "BDT", hidden: false }),
    },
    experienceLevel: {
      type: String,
      required: true,
      trim: true,
    },
    openings: {
      type: Number,
      default: 1,
      min: 1,
    },
    status: {
      type: String,
      enum: Object.values(JobStatus),
      default: JobStatus.DRAFT,
    },
    moderationStatus: {
      type: String,
      enum: Object.values(JobModerationStatus),
      default: JobModerationStatus.ACTIVE,
    },
    moderationReason: {
      type: String,
      default: "",
      trim: true,
    },
    moderatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    moderatedAt: {
      type: Date,
    },
    deadline: {
      type: Date,
      required: true,
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ moderationStatus: 1, status: 1, createdAt: -1 });
jobSchema.index({ companyId: 1 });
jobSchema.index({ title: "text", description: "text", skills: "text" });

export const Job = model<IJob>("Job", jobSchema);
