import type { ApiResponse } from "@/types/api.types";

export interface IMessageSender {
  _id: string;
  name: string;
  avatar?: string;
  role: "CANDIDATE" | "EMPLOYER" | "SUPER_ADMIN";
}

export interface IMessage {
  _id: string;
  applicationId: string;
  senderId: string | IMessageSender;
  senderRole: "CANDIDATE" | "EMPLOYER";
  text: string;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessageListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedMessagesResponse
  extends Omit<ApiResponse<IMessage[]>, "meta"> {
  meta?: MessageListMeta;
}

export interface SendMessagePayload {
  applicationId: string;
  text: string;
}

export interface MarkMessagesReadResponse {
  modifiedCount: number;
  readAt: string;
}
