import { baseApi } from "@/store/api/baseApi";
import { ApiResponse } from "@/types/api.types";
import {
  CompanyListParams,
  ICompany,
  ICompanyInvitation,
  ICompanyMember,
  InviteMemberArgs,
  RemoveMemberArgs,
  RespondInvitationArgs,
  UpdateCompanyArgs,
} from "@/types/company.types";

export const companyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyCompany: builder.query<ApiResponse<ICompany>, void>({
      query: () => "/companies/me",
      providesTags: ["Company"],
    }),

    createCompany: builder.mutation<ApiResponse<ICompany>, FormData>({
      query: (body) => ({
        url: "/companies",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Company"],
    }),

    updateCompany: builder.mutation<ApiResponse<ICompany>, UpdateCompanyArgs>({
      query: ({ id, body }) => ({
        url: `/companies/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Company"],
    }),

    getApprovedCompanies: builder.query<
      ApiResponse<ICompany[]>,
      CompanyListParams | void
    >({
      query: (params) => ({
        url: "/companies",
        params: params ?? undefined,
      }),
      providesTags: ["Company"],
    }),

    getCompanyBySlug: builder.query<ApiResponse<ICompany>, string>({
      query: (slug) => `/companies/${slug}`,
      providesTags: ["Company"],
    }),

    getCompanyMembers: builder.query<ApiResponse<ICompanyMember[]>, void>({
      query: () => "/companies/me/members",
      providesTags: ["CompanyTeam"],
    }),

    inviteCompanyMember: builder.mutation<
      ApiResponse<ICompanyMember>,
      InviteMemberArgs
    >({
      query: ({ companyId, email }) => ({
        url: `/companies/${companyId}/members`,
        method: "POST",
        body: { email, role: "RECRUITER" },
      }),
      invalidatesTags: ["CompanyTeam"],
    }),

    removeCompanyMember: builder.mutation<
      ApiResponse<null>,
      RemoveMemberArgs
    >({
      query: ({ companyId, memberId }) => ({
        url: `/companies/${companyId}/members/${memberId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["CompanyTeam"],
    }),

    getMyInvitations: builder.query<ApiResponse<ICompanyInvitation[]>, void>({
      query: () => "/companies/invitations/me",
      providesTags: ["CompanyInvitation"],
    }),

    respondToInvitation: builder.mutation<
      ApiResponse<ICompanyInvitation | { status: "DECLINED" }>,
      RespondInvitationArgs
    >({
      query: ({ invitationId, action }) => ({
        url: `/companies/invitations/${invitationId}/respond`,
        method: "PATCH",
        body: { action },
      }),
      invalidatesTags: ["CompanyInvitation", "Company", "CompanyTeam", "Job"],
    }),
  }),
});

export const {
  useGetMyCompanyQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useGetApprovedCompaniesQuery,
  useGetCompanyBySlugQuery,
  useGetCompanyMembersQuery,
  useInviteCompanyMemberMutation,
  useRemoveCompanyMemberMutation,
  useGetMyInvitationsQuery,
  useRespondToInvitationMutation,
} = companyApi;
