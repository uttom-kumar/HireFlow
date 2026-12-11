import { baseApi } from "@/store/api/baseApi";
import type {
  AdminOverviewAnalyticsData,
  EmployerAnalyticsData,
  GetAdminAnalyticsOverviewQuery,
  GetEmployerAnalyticsQuery,
} from "@/types/analytics.types";
import type { ApiResponse } from "@/types/api.types";

function buildAnalyticsQueryString(params?: GetEmployerAnalyticsQuery | void) {
  if (!params) return "";
  const searchParams = new URLSearchParams();

  if (params.days !== undefined) {
    searchParams.set("days", String(params.days));
  }
  if (params.sort) {
    searchParams.set("sort", params.sort);
  }
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEmployerAnalytics: builder.query<
      ApiResponse<EmployerAnalyticsData>,
      GetEmployerAnalyticsQuery | void
    >({
      query: (params) => ({
        url: `/analytics/employer${buildAnalyticsQueryString(params)}`,
        method: "GET",
      }),
      providesTags: ["Analytics"],
    }),

    getAdminAnalyticsOverview: builder.query<
      ApiResponse<AdminOverviewAnalyticsData>,
      GetAdminAnalyticsOverviewQuery | void
    >({
      query: (params) => ({
        url: `/analytics/admin/overview${buildAnalyticsQueryString(params)}`,
        method: "GET",
      }),
      providesTags: ["Analytics"],
    }),
  }),
});

export const {
  useGetEmployerAnalyticsQuery,
  useGetAdminAnalyticsOverviewQuery,
} = analyticsApi;
