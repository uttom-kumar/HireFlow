import { model, Schema } from "mongoose";
import { IPushSubscription } from "./notification.interface";

const pushSubscriptionSchema = new Schema<IPushSubscription>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    endpoint: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    keys: {
      p256dh: {
        type: String,
        required: true,
        trim: true,
      },
      auth: {
        type: String,
        required: true,
        trim: true,
      },
    },
    userAgent: {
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

pushSubscriptionSchema.index({ userId: 1 });

export const PushSubscription = model<IPushSubscription>(
  "PushSubscription",
  pushSubscriptionSchema
);
