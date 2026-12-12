import { model, Schema } from "mongoose";
import { PLAN_JOB_LIMITS } from "./payment.constants";
import {
  ISubscription,
  SubscriptionPlan,
  SubscriptionStatus,
} from "./subscription.interface";

const subscriptionSchema = new Schema<ISubscription>(
  {
    companyId: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      unique: true,
    },
    plan: {
      type: String,
      enum: Object.values(SubscriptionPlan),
      default: SubscriptionPlan.FREE,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(SubscriptionStatus),
      default: SubscriptionStatus.ACTIVE,
      required: true,
    },
    jobLimit: {
      type: Number,
      default: PLAN_JOB_LIMITS[SubscriptionPlan.FREE],
      min: 1,
      required: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    providerRef: {
      type: String,
      default: "",
      trim: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

subscriptionSchema.index({ providerRef: 1 });

export const Subscription = model<ISubscription>(
  "Subscription",
  subscriptionSchema
);
