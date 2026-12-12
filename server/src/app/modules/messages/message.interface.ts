import { Types } from "mongoose";
import { Role } from "../users/user.interface";

export interface IMessage {
  _id?: Types.ObjectId;
  applicationId: Types.ObjectId;
  senderId: Types.ObjectId;
  senderRole: Role.CANDIDATE | Role.EMPLOYER;
  text: string;
  readAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
