import { model, Schema } from "mongoose";
import { IOtp } from "./otp.interface";

const OtpSchema = new Schema<IOtp>(
  {
    email: {
      type: String,
      lowercase: true,
      required: true,
    },

    otp: {
      type: Number,
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    resetTokenHash: {
      type: String,
      default: null,
    },
    expAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Otp = model<IOtp>("Otp", OtpSchema);
