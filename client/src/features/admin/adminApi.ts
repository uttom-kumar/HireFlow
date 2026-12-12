import { baseApi } from "@/store/api/baseApi";
import type {
  AdminAuditLogItem,
  AdminCompanyItem,
  AdminJobItem,
  AdminUserItem,
  GetAdminAuditLogsQuery,
  GetAdminCompaniesQuery,
  GetAdminJobsQuery,
  GetAdminUsersQuery,
  ModerateJobPayload,
  PaginatedApiResponse,
  UpdateUserStatusPayload,
  VerifyCompanyPayload,
} from "@/types/admin.types";
import type { ApiResponse } from "@/types/api.types";
import type { ICompany } from "@/types/company.types";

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

export const adminApi = baseApi.injectEndpoints({
  overrideExisting: process.env.NODE_ENV === "development",
  endpoints: (builder) => ({
    getAdminCompanies: builder.query<
      PaginatedApiResponse<AdminCompanyItem[]>,
      GetAdminCompaniesQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
          verifyStatus: params?.verifyStatus,
        });
        return {
          url: `/admin/companies${queryString}`,
          method: "GET",
        };
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "Company" as const,
                id: _id,
              })),
              { type: "Company" as const, id: "ADMIN_LIST" },
            ]
          : [{ type: "Company" as const, id: "ADMIN_LIST" }],
    }),

    verifyCompany: builder.mutation<ApiResponse<ICompany>, VerifyCompanyPayload>(
      {
        query: ({ id, status, rejectReason }) => ({
          url: `/admin/companies/${id}/verify`,
          method: "PATCH",
          body: {
            status,
            ...(rejectReason ? { rejectReason } : {}),
          },
        }),
        invalidatesTags: (_result, _error, { id }) => [
          { type: "Company", id },
          { type: "Company", id: "ADMIN_LIST" },
          "Company",
          "AuditLog",
        ],
      }
    ),

    getAdminUsers: builder.query<
      PaginatedApiResponse<AdminUserItem[]>,
      GetAdminUsersQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
          role: params?.role,
          search: params?.search,
        });
        return {
          url: `/admin/users${queryString}`,
          method: "GET",
        };
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "AdminUsers" as const,
                id: _id,
              })),
              { type: "AdminUsers" as const, id: "LIST" },
            ]
          : [{ type: "AdminUsers" as const, id: "LIST" }],
    }),

    updateUserStatus: builder.mutation<
      ApiResponse<AdminUserItem>,
      UpdateUserStatusPayload
    >({
      query: ({ id, accountStatus }) => ({
        url: `/admin/users/${id}/status`,
        method: "PATCH",
        body: { accountStatus },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "AdminUsers", id },
        { type: "AdminUsers", id: "LIST" },
        "AuditLog",
      ],
    }),

    getAdminJobs: builder.query<
      PaginatedApiResponse<AdminJobItem[]>,
      GetAdminJobsQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
          status: params?.status,
          moderationStatus: params?.moderationStatus,
          search: params?.search,
        });
        return {
          url: `/admin/jobs${queryString}`,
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
              { type: "Job" as const, id: "ADMIN_LIST" },
            ]
          : [{ type: "Job" as const, id: "ADMIN_LIST" }],
    }),

    moderateJob: builder.mutation<ApiResponse<AdminJobItem>, ModerateJobPayload>({
      query: ({ id, moderationStatus, moderationReason }) => ({
        url: `/admin/jobs/${id}/moderate`,
        method: "PATCH",
        body: {
          moderationStatus,
          ...(moderationReason ? { moderationReason } : {}),
        },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Job", id },
        { type: "Job", id: "ADMIN_LIST" },
        "Job",
        "AuditLog",
      ],
    }),

    getAdminAuditLogs: builder.query<
      PaginatedApiResponse<AdminAuditLogItem[]>,
      GetAdminAuditLogsQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
          action: params?.action,
          targetType: params?.targetType,
          search: params?.search,
        });
        return {
          url: `/admin/audit-logs${queryString}`,
          method: "GET",
        };
      },
      providesTags: ["AuditLog"],
    }),
  }),
});

export const {
  useGetAdminCompaniesQuery,
  useVerifyCompanyMutation,
  useGetAdminUsersQuery,
  useUpdateUserStatusMutation,
  useGetAdminJobsQuery,
  useModerateJobMutation,
  useGetAdminAuditLogsQuery,
} = adminApi;
