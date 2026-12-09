import { model, Schema } from "mongoose";
import {
  CompanyRole,
  IMembership,
  MembershipStatus,
} from "./membership.interface";

const membershipSchema = new Schema<IMembership>(
  {
    companyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: Object.values(CompanyRole),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(MembershipStatus),
      default: MembershipStatus.ACTIVE,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

membershipSchema.index({ companyId: 1, userId: 1 }, { unique: true });

export const Membership = model<IMembership>("Membership", membershipSchema);
