import { baseApi } from "@/store/api/baseApi";
import { ApiResponse } from "@/types/api.types";
import {
  CompanyListParams,
  ICompany,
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
  }),
});

export const {
  useGetMyCompanyQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useGetApprovedCompaniesQuery,
  useGetCompanyBySlugQuery,
} = companyApi;
