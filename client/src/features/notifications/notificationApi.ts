import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  GetNotificationsQuery,
  INotification,
  PaginatedNotificationsResponse,
  UnreadCountResponse,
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
  }),
});

export const {
  useGetMyNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationApi;
