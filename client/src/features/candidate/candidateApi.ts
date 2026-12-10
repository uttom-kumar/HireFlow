import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  ICandidateProfile,
  ResumeUploadResponse,
  SignedResumeUrlResponse,
  UpsertCandidateProfileRequest,
} from "@/types/candidate.types";

export const candidateApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyCandidateProfile: builder.query<ApiResponse<ICandidateProfile>, void>({
      query: () => ({
        url: "/candidate/profile",
        method: "GET",
      }),
      providesTags: ["CandidateProfile"],
    }),

    upsertCandidateProfile: builder.mutation<
      ApiResponse<ICandidateProfile>,
      UpsertCandidateProfileRequest
    >({
      query: (body) => ({
        url: "/candidate/profile",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["CandidateProfile", "JobMatch"],
    }),

    uploadCandidateResume: builder.mutation<
      ApiResponse<ResumeUploadResponse>,
      FormData
    >({
      query: (body) => ({
        url: "/candidate/resume",
        method: "POST",
        body,
      }),
      invalidatesTags: ["CandidateProfile"],
    }),

    getMyResumeSignedUrl: builder.query<
      ApiResponse<SignedResumeUrlResponse>,
      void
    >({
      query: () => ({
        url: "/candidate/resume",
        method: "GET",
      }),
      keepUnusedDataFor: 0,
    }),

    deleteCandidateResume: builder.mutation<
      ApiResponse<{ hasResume: boolean }>,
      void
    >({
      query: () => ({
        url: "/candidate/resume",
        method: "DELETE",
      }),
      invalidatesTags: ["CandidateProfile"],
    }),
  }),
});

export const {
  useGetMyCandidateProfileQuery,
  useUpsertCandidateProfileMutation,
  useUploadCandidateResumeMutation,
  useDeleteCandidateResumeMutation,
  useLazyGetMyResumeSignedUrlQuery,
} = candidateApi;
