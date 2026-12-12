import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  GetNotificationsQuery,
  INotification,
  PaginatedNotificationsResponse,
  PushSubscriptionPayload,
  PushUnsubscribePayload,
  UnreadCountResponse,
  VapidPublicKeyResponse,
} from "@/types/notification.types";

function buildQueryString(params?: GetNotificationsQuery) {
  const searchParams = new URLSearchParams();
  if (params?.page !== undefined) searchParams.set("page", String(params.page));
  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params?.isRead !== undefined) {
    searchParams.set("isRead", String(params.isRead));
  }
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export const notificationApi = baseApi.injectEndpoints({
  overrideExisting: process.env.NODE_ENV === "development",
  endpoints: (builder) => ({
    getMyNotifications: builder.query<
      PaginatedNotificationsResponse,
      GetNotificationsQuery | void
    >({
      query: (params) => ({
        url: `/notifications${buildQueryString(params ?? undefined)}`,
        method: "GET",
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "Notification" as const,
                id: _id,
              })),
              { type: "Notification" as const, id: "LIST" },
            ]
          : [{ type: "Notification" as const, id: "LIST" }],
    }),

    getUnreadNotificationCount: builder.query<
      ApiResponse<UnreadCountResponse>,
      void
    >({
      query: () => ({
        url: "/notifications/unread-count",
        method: "GET",
      }),
      providesTags: [{ type: "Notification", id: "UNREAD_COUNT" }],
    }),

    markNotificationRead: builder.mutation<ApiResponse<INotification>, string>({
      query: (id) => ({
        url: `/notifications/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Notification", id },
        { type: "Notification", id: "LIST" },
        { type: "Notification", id: "UNREAD_COUNT" },
      ],
    }),

    markAllNotificationsRead: builder.mutation<
      ApiResponse<{ modifiedCount: number }>,
      void
    >({
      query: () => ({
        url: "/notifications/read-all",
        method: "PATCH",
      }),
      invalidatesTags: [
        { type: "Notification", id: "LIST" },
        { type: "Notification", id: "UNREAD_COUNT" },
        "Notification",
      ],
    }),

    getVapidPublicKey: builder.query<ApiResponse<VapidPublicKeyResponse>, void>(
      {
        query: () => ({
          url: "/notifications/push/vapid-public-key",
          method: "GET",
        }),
      }
    ),

    subscribePush: builder.mutation<
      ApiResponse<{ _id: string; endpoint: string }>,
      PushSubscriptionPayload
    >({
      query: (body) => ({
        url: "/notifications/push/subscribe",
        method: "POST",
        body,
      }),
    }),

    unsubscribePush: builder.mutation<
      ApiResponse<{ deletedCount: number }>,
      PushUnsubscribePayload
    >({
      query: (body) => ({
        url: "/notifications/push/unsubscribe",
        method: "DELETE",
        body,
      }),
    }),
  }),
});

export const {
  useGetMyNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetVapidPublicKeyQuery,
  useSubscribePushMutation,
  useUnsubscribePushMutation,
} = notificationApi;
