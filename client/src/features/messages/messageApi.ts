import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  IMessage,
  MarkMessagesReadResponse,
  PaginatedMessagesResponse,
  SendMessagePayload,
} from "@/types/message.types";

export const messageApi = baseApi.injectEndpoints({
  overrideExisting: process.env.NODE_ENV === "development",
  endpoints: (builder) => ({
    getApplicationMessages: builder.query<
      PaginatedMessagesResponse,
      { applicationId: string; page?: number; limit?: number }
    >({
      query: ({ applicationId, page = 1, limit = 50 }) => ({
        url: `/applications/${applicationId}/messages?page=${page}&limit=${limit}`,
        method: "GET",
      }),
      providesTags: (_result, _error, { applicationId }) => [
        { type: "Message", id: applicationId },
      ],
    }),

    sendApplicationMessage: builder.mutation<
      ApiResponse<IMessage>,
      SendMessagePayload
    >({
      query: ({ applicationId, text }) => ({
        url: `/applications/${applicationId}/messages`,
        method: "POST",
        body: { text },
      }),
      invalidatesTags: (_result, _error, { applicationId }) => [
        { type: "Message", id: applicationId },
      ],
    }),

    markApplicationMessagesRead: builder.mutation<
      ApiResponse<MarkMessagesReadResponse>,
      string
    >({
      query: (applicationId) => ({
        url: `/applications/${applicationId}/messages/read`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, applicationId) => [
        { type: "Message", id: applicationId },
      ],
    }),
  }),
});

export const {
  useGetApplicationMessagesQuery,
  useSendApplicationMessageMutation,
  useMarkApplicationMessagesReadMutation,
} = messageApi;
