import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  GetMyInterviewsQuery,
  IInterview,
  RescheduleInterviewRequest,
  ScheduleInterviewRequest,
  UpdateInterviewStatusRequest,
} from "@/types/interview.types";

function buildMyInterviewsQuery(params?: GetMyInterviewsQuery) {
  const searchParams = new URLSearchParams();
  if (params?.upcoming !== undefined) {
    searchParams.set("upcoming", String(params.upcoming));
  }
  if (params?.status) {
    searchParams.set("status", params.status);
  }
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export const interviewApi = baseApi.injectEndpoints({
  overrideExisting: process.env.NODE_ENV === "development",
  endpoints: (builder) => ({
    getApplicationInterviews: builder.query<ApiResponse<IInterview[]>, string>({
      query: (applicationId) => `/applications/${applicationId}/interviews`,
      providesTags: (_result, _error, applicationId) => [
        { type: "Interview", id: `APP_${applicationId}` },
      ],
    }),

    getMyInterviews: builder.query<
      ApiResponse<IInterview[]>,
      GetMyInterviewsQuery | void
    >({
      query: (params) =>
        `/interviews/me${buildMyInterviewsQuery(params ?? undefined)}`,
      providesTags: [{ type: "Interview", id: "MY_LIST" }],
    }),

    scheduleInterview: builder.mutation<
      ApiResponse<IInterview>,
      ScheduleInterviewRequest
    >({
      query: ({ applicationId, ...body }) => ({
        url: `/applications/${applicationId}/interviews`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { applicationId }) => [
        { type: "Interview", id: `APP_${applicationId}` },
        { type: "Interview", id: "MY_LIST" },
      ],
    }),

    rescheduleInterview: builder.mutation<
      ApiResponse<IInterview>,
      RescheduleInterviewRequest
    >({
      query: ({ id, scheduledAt, mode, link, location, note }) => ({
        url: `/interviews/${id}`,
        method: "PATCH",
        body: { scheduledAt, mode, link, location, note },
      }),
      invalidatesTags: (_result, _error, { applicationId }) => [
        { type: "Interview", id: `APP_${applicationId}` },
        { type: "Interview", id: "MY_LIST" },
      ],
    }),

    updateInterviewStatus: builder.mutation<
      ApiResponse<IInterview>,
      UpdateInterviewStatusRequest
    >({
      query: ({ id, status, note }) => ({
        url: `/interviews/${id}/status`,
        method: "PATCH",
        body: { status, ...(note ? { note } : {}) },
      }),
      invalidatesTags: (_result, _error, { applicationId }) => [
        { type: "Interview", id: `APP_${applicationId}` },
        { type: "Interview", id: "MY_LIST" },
      ],
    }),
  }),
});

export const {
  useGetApplicationInterviewsQuery,
  useGetMyInterviewsQuery,
  useScheduleInterviewMutation,
  useRescheduleInterviewMutation,
  useUpdateInterviewStatusMutation,
} = interviewApi;
