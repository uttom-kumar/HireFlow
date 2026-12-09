import { model, Schema, Types } from "mongoose";

export interface IJobView {
  jobId: Types.ObjectId;
  viewerKey: string;
  createdAt?: Date;
}

const jobViewSchema = new Schema<IJobView>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    viewerKey: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

jobViewSchema.index({ jobId: 1, viewerKey: 1 }, { unique: true });

export const JobView = model<IJobView>("JobView", jobViewSchema);
