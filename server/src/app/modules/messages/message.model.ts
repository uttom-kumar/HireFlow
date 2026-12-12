import { model, Schema } from "mongoose";
import { Role } from "../users/user.interface";
import { IMessage } from "./message.interface";

const messageSchema = new Schema<IMessage>(
  {
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderRole: {
      type: String,
      enum: [Role.CANDIDATE, Role.EMPLOYER],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

messageSchema.index({ applicationId: 1, createdAt: 1 });
messageSchema.index({ applicationId: 1, senderId: 1, readAt: 1 });

export const Message = model<IMessage>("Message", messageSchema);
