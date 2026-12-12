import { model, Schema } from "mongoose";
import { JobType, WorkMode } from "../jobs/job.interface";
import { ICandidateProfile } from "./candidate.interface";

const experienceSchema = new Schema(
  {
    company: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    from: { type: Date, required: true },
    to: { type: Date, default: null },
    current: { type: Boolean, default: false },
    description: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const educationSchema = new Schema(
  {
    institute: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    from: { type: Date, required: true },
    to: { type: Date, default: null },
  },
  { _id: false }
);

const linksSchema = new Schema(
  {
    github: { type: String, default: "", trim: true },
    linkedin: { type: String, default: "", trim: true },
    portfolio: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const normalizeLowerUnique = (items: string[]) =>
  Array.from(
    new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean))
  );

const jobAlertSchema = new Schema(
  {
    enabled: { type: Boolean, default: false },
    skills: {
      type: [String],
      default: [],
      set: normalizeLowerUnique,
    },
    jobTypes: {
      type: [String],
      enum: Object.values(JobType),
      default: [],
    },
    workModes: {
      type: [String],
      enum: Object.values(WorkMode),
      default: [],
    },
    location: {
      type: String,
      default: "",
      trim: true,
    },
    minSalary: {
      type: Number,
      default: null,
      min: 0,
    },
  },
  { _id: false }
);

const candidateProfileSchema = new Schema<ICandidateProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    headline: {
      type: String,
      default: "",
      trim: true,
    },
    summary: {
      type: String,
      default: "",
      maxlength: 1000,
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
      set: (skills: string[]) =>
        Array.from(
          new Set(
            skills.map((skill) => skill.trim().toLowerCase()).filter(Boolean)
          )
        ),
    },
    experience: {
      type: [experienceSchema],
      default: [],
    },
    education: {
      type: [educationSchema],
      default: [],
    },
    resumeUrl: {
      type: String,
      default: "",
      select: false,
    },
    resumePublicId: {
      type: String,
      default: "",
      select: false,
    },
    location: {
      type: String,
      default: "",
      trim: true,
    },
    expectedSalary: {
      type: Number,
      default: null,
      min: 0,
    },
    links: {
      type: linksSchema,
      default: () => ({ github: "", linkedin: "", portfolio: "" }),
    },
    jobAlert: {
      type: jobAlertSchema,
      default: () => ({
        enabled: false,
        skills: [],
        jobTypes: [],
        workModes: [],
        location: "",
        minSalary: null,
      }),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

candidateProfileSchema.index({ "jobAlert.enabled": 1 });

export const CandidateProfile = model<ICandidateProfile>(
  "CandidateProfile",
  candidateProfileSchema
);
