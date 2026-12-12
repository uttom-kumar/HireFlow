import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  CreateJobRequest,
  GetMyCompanyJobsQuery,
  GetPublicJobsQuery,
  IJob,
  IJobMatchResult,
  PaginatedJobsResponse,
  UpdateJobArgs,
  UpdateJobStatusArgs,
} from "@/types/job.types";

function buildQueryString(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined) return;
    const strValue = String(value).trim();
    if (strValue.length > 0) {
      searchParams.set(key, strValue);
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export const jobApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicJobs: builder.query<
      PaginatedJobsResponse,
      GetPublicJobsQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
          search: params?.search,
          type: params?.type,
          workMode: params?.workMode,
          location: params?.location,
          skills: params?.skills,
          salaryMin: params?.salaryMin,
          sort: params?.sort,
        });
        return {
          url: `/jobs${queryString}`,
          method: "GET",
        };
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "Job" as const,
                id: _id,
              })),
              { type: "Job" as const, id: "PUBLIC_LIST" },
            ]
          : [{ type: "Job" as const, id: "PUBLIC_LIST" }],
    }),

    getMyCompanyJobs: builder.query<
      PaginatedJobsResponse,
      GetMyCompanyJobsQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
          status: params?.status,
        });
        return {
          url: `/jobs/company/me${queryString}`,
          method: "GET",
        };
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "Job" as const,
                id: _id,
              })),
              { type: "Job" as const, id: "MY_COMPANY_LIST" },
            ]
          : [{ type: "Job" as const, id: "MY_COMPANY_LIST" }],
    }),

    getJobById: builder.query<ApiResponse<IJob>, string>({
      query: (id) => ({
        url: `/jobs/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Job", id }],
    }),

    getJobMatch: builder.query<ApiResponse<IJobMatchResult>, string>({
      query: (id) => ({
        url: `/jobs/${id}/match`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "JobMatch", id }],
    }),

    createJob: builder.mutation<ApiResponse<IJob>, CreateJobRequest>({
      query: (body) => ({
        url: "/jobs",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Job", id: "MY_COMPANY_LIST" }, "Job"],
    }),

    updateJob: builder.mutation<ApiResponse<IJob>, UpdateJobArgs>({
      query: ({ id, body }) => ({
        url: `/jobs/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Job", id },
        { type: "Job", id: "MY_COMPANY_LIST" },
      ],
    }),

    updateJobStatus: builder.mutation<ApiResponse<IJob>, UpdateJobStatusArgs>({
      query: ({ id, status }) => ({
        url: `/jobs/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Job", id },
        { type: "Job", id: "MY_COMPANY_LIST" },
        "Job",
        "Subscription",
      ],
    }),

    deleteJob: builder.mutation<ApiResponse<null>, string>({
      query: (id) => ({
        url: `/jobs/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Job", id },
        { type: "Job", id: "MY_COMPANY_LIST" },
        "Job",
      ],
    }),
  }),
});

export const {
  useGetPublicJobsQuery,
  useGetMyCompanyJobsQuery,
  useGetJobByIdQuery,
  useGetJobMatchQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useUpdateJobStatusMutation,
  useDeleteJobMutation,
} = jobApi;
