import type { ApiResponse } from "@/types/api.types";

export type NotificationType =
  | "APPLICATION_RECEIVED"
  | "STAGE_CHANGED"
  | "COMPANY_VERIFIED"
  | "JOB_MODERATED"
  | "TEAM_INVITED"
  | "INTERVIEW_SCHEDULED"
  | "INTERVIEW_RESCHEDULED"
  | "INTERVIEW_CANCELLED"
  | "MESSAGE_RECEIVED";

export interface INotification {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  text: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedNotificationsResponse
  extends Omit<ApiResponse<INotification[]>, "meta"> {
  meta?: NotificationListMeta;
}

export interface GetNotificationsQuery {
  page?: number;
  limit?: number;
  isRead?: boolean;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface VapidPublicKeyResponse {
  enabled: boolean;
  publicKey: string | null;
}

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushUnsubscribePayload {
  endpoint: string;
}
