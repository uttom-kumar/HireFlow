import { model, Schema } from "mongoose";
import { ApplicationStage, IApplication } from "./application.interface";

const applicationHistorySchema = new Schema(
  {
    stage: {
      type: String,
      enum: Object.values(ApplicationStage),
      required: true,
    },
    by: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    note: {
      type: String,
      default: "",
      trim: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const applicationNoteSchema = new Schema(
  {
    by: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const applicationMatchDetailsSchema = new Schema(
  {
    version: { type: Number, required: true },
    skillScore: { type: Number, default: null },
    experienceScore: { type: Number, default: null },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    experienceMatched: {
      type: String,
      enum: ["MEETS", "ONE_STEP_BELOW", "BELOW", null],
      default: null,
    },
    candidateYears: { type: Number, default: 0 },
    candidateStep: { type: Number, default: 0 },
    requiredStep: { type: Number, default: 0 },
    requiredLevel: { type: String, default: "" },
  },
  { _id: false }
);

const applicationSchema = new Schema<IApplication>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    companyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    resumeUrl: {
      type: String,
      required: true,
      select: false,
    },
    resumePublicId: {
      type: String,
      required: true,
      select: false,
    },
    coverLetter: {
      type: String,
      default: "",
      trim: true,
    },
    stage: {
      type: String,
      enum: Object.values(ApplicationStage),
      default: ApplicationStage.APPLIED,
    },
    history: {
      type: [applicationHistorySchema],
      default: [],
    },
    notes: {
      type: [applicationNoteSchema],
      default: [],
      select: false,
    },
    matchScore: {
      type: Number,
      default: null,
    },
    matchDetails: {
      type: applicationMatchDetailsSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });
applicationSchema.index({ jobId: 1, matchScore: -1, createdAt: -1 });
applicationSchema.index({ candidateId: 1, createdAt: -1 });
applicationSchema.index({ companyId: 1, createdAt: -1 });
applicationSchema.index({ companyId: 1, stage: 1 });
applicationSchema.index({ companyId: 1, jobId: 1 });
applicationSchema.index({ createdAt: -1 });

export const Application = model<IApplication>(
  "Application",
  applicationSchema
);
