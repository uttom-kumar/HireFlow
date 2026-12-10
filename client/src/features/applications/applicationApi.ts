import { companyApi } from "@/features/company/companyApi";
import { jobApi } from "@/features/jobs/jobApi";
import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  AddApplicationNoteArgs,
  ApplyJobArgs,
  GetJobApplicationsQuery,
  GetMyApplicationsQuery,
  GetSavedJobsQuery,
  IApplication,
  ISavedJob,
  PaginatedApplicationsResponse,
  PaginatedSavedJobsResponse,
  UpdateApplicationStageArgs,
} from "@/types/application.types";
import type { SignedResumeUrlResponse } from "@/types/candidate.types";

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

export const applicationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    applyToJob: builder.mutation<ApiResponse<IApplication>, ApplyJobArgs>({
      query: ({ jobId, coverLetter }) => ({
        url: `/jobs/${jobId}/apply`,
        method: "POST",
        body: coverLetter?.trim() ? { coverLetter: coverLetter.trim() } : {},
      }),
      invalidatesTags: (_result, _error, { jobId }) => [
        { type: "Job", id: jobId },
        { type: "Application", id: "MY_LIST" },
        "Application",
      ],
    }),

    getMyApplications: builder.query<
      PaginatedApplicationsResponse,
      GetMyApplicationsQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
          stage: params?.stage,
        });
        return {
          url: `/applications/me${queryString}`,
          method: "GET",
        };
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "Application" as const,
                id: _id,
              })),
              { type: "Application" as const, id: "MY_LIST" },
            ]
          : [{ type: "Application" as const, id: "MY_LIST" }],
    }),

    getApplicationById: builder.query<ApiResponse<IApplication>, string>({
      query: (id) => ({
        url: `/applications/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Application", id }],
    }),

    getJobApplications: builder.query<
      PaginatedApplicationsResponse,
      GetJobApplicationsQuery
    >({
      query: ({ jobId, page, limit, stage, sort }) => {
        const queryString = buildQueryString({
          page,
          limit,
          stage,
          sort,
        });
        return {
          url: `/jobs/${jobId}/applications${queryString}`,
          method: "GET",
        };
      },
      providesTags: (result, _error, { jobId }) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "Application" as const,
                id: _id,
              })),
              { type: "Application" as const, id: `JOB_${jobId}` },
            ]
          : [{ type: "Application" as const, id: `JOB_${jobId}` }],
    }),

    withdrawApplication: builder.mutation<ApiResponse<IApplication>, string>({
      query: (id) => ({
        url: `/applications/${id}/withdraw`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Application", id },
        { type: "Application", id: "MY_LIST" },
        "Job",
      ],
    }),

    updateApplicationStage: builder.mutation<
      ApiResponse<IApplication>,
      UpdateApplicationStageArgs
    >({
      query: ({ id, stage, note }) => ({
        url: `/applications/${id}/stage`,
        method: "PATCH",
        body: {
          stage,
          ...(note?.trim() ? { note: note.trim() } : {}),
        },
      }),
      async onQueryStarted(
        { id, stage, note },
        { dispatch, getState, queryFulfilled }
      ) {
        const patchResults: Array<{ undo: () => void }> = [];
        const cachedArgs = applicationApi.util.selectCachedArgsForQuery(
          getState(),
          "getJobApplications"
        );

        for (const queryArgs of cachedArgs) {
          const patch = dispatch(
            applicationApi.util.updateQueryData(
              "getJobApplications",
              queryArgs,
              (draft) => {
                const target = draft.data?.find((item) => item._id === id);
                if (target) {
                  target.stage = stage;
                  target.history = [
                    ...(target.history ?? []),
                    {
                      stage,
                      by: "me",
                      note: note?.trim() ?? "",
                      at: new Date().toISOString(),
                    },
                  ];
                }
              }
            )
          );
          patchResults.push(patch);
        }

        const singlePatch = dispatch(
          applicationApi.util.updateQueryData(
            "getApplicationById",
            id,
            (draft) => {
              if (draft.data) {
                draft.data.stage = stage;
              }
            }
          )
        );
        patchResults.push(singlePatch);

        try {
          await queryFulfilled;
        } catch {
          for (const patch of patchResults) {
            patch.undo();
          }
        }
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Application", id },
        { type: "Application", id: "MY_LIST" },
        "Application",
      ],
    }),

    addApplicationNote: builder.mutation<
      ApiResponse<IApplication>,
      AddApplicationNoteArgs
    >({
      query: ({ id, text }) => ({
        url: `/applications/${id}/notes`,
        method: "POST",
        body: { text: text.trim() },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Application", id },
      ],
    }),

    getApplicationResumeSignedUrl: builder.query<
      ApiResponse<SignedResumeUrlResponse>,
      string
    >({
      query: (id) => ({
        url: `/applications/${id}/resume`,
        method: "GET",
      }),
      keepUnusedDataFor: 0,
    }),

    getSavedJobs: builder.query<
      PaginatedSavedJobsResponse,
      GetSavedJobsQuery | void
    >({
      query: (params) => {
        const queryString = buildQueryString({
          page: params?.page,
          limit: params?.limit,
        });
        return {
          url: `/saved-jobs${queryString}`,
          method: "GET",
        };
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ _id }) => ({
                type: "SavedJob" as const,
                id: _id,
              })),
              { type: "SavedJob" as const, id: "LIST" },
            ]
          : [{ type: "SavedJob" as const, id: "LIST" }],
    }),

    saveJob: builder.mutation<ApiResponse<ISavedJob>, string>({
      query: (jobId) => ({
        url: `/saved-jobs/${jobId}`,
        method: "POST",
      }),
      async onQueryStarted(jobId, { dispatch, getState, queryFulfilled }) {
        const patchResults: Array<{ undo: () => void }> = [];

        const publicJobArgs = jobApi.util.selectCachedArgsForQuery(
          getState(),
          "getPublicJobs"
        );
        for (const args of publicJobArgs) {
          patchResults.push(
            dispatch(
              jobApi.util.updateQueryData("getPublicJobs", args, (draft) => {
                const target = draft.data?.find((item) => item._id === jobId);
                if (target) target.isSaved = true;
              })
            )
          );
        }

        patchResults.push(
          dispatch(
            jobApi.util.updateQueryData("getJobById", jobId, (draft) => {
              if (draft.data) draft.data.isSaved = true;
            })
          )
        );

        const companySlugArgs = companyApi.util.selectCachedArgsForQuery(
          getState(),
          "getCompanyBySlug"
        );
        for (const slug of companySlugArgs) {
          patchResults.push(
            dispatch(
              companyApi.util.updateQueryData(
                "getCompanyBySlug",
                slug,
                (draft) => {
                  const target = draft.data?.openJobs?.find(
                    (item) => item._id === jobId
                  );
                  if (target) target.isSaved = true;
                }
              )
            )
          );
        }

        try {
          await queryFulfilled;
        } catch (err) {
          const status = (err as { error?: { status?: number } })?.error
            ?.status;
          if (status !== 409) {
            for (const patch of patchResults) {
              patch.undo();
            }
          }
        }
      },
      invalidatesTags: [{ type: "SavedJob", id: "LIST" }, "SavedJob"],
    }),

    unsaveJob: builder.mutation<ApiResponse<null>, string>({
      query: (jobId) => ({
        url: `/saved-jobs/${jobId}`,
        method: "DELETE",
      }),
      async onQueryStarted(jobId, { dispatch, getState, queryFulfilled }) {
        const patchResults: Array<{ undo: () => void }> = [];

        const publicJobArgs = jobApi.util.selectCachedArgsForQuery(
          getState(),
          "getPublicJobs"
        );
        for (const args of publicJobArgs) {
          patchResults.push(
            dispatch(
              jobApi.util.updateQueryData("getPublicJobs", args, (draft) => {
                const target = draft.data?.find((item) => item._id === jobId);
                if (target) target.isSaved = false;
              })
            )
          );
        }

        patchResults.push(
          dispatch(
            jobApi.util.updateQueryData("getJobById", jobId, (draft) => {
              if (draft.data) draft.data.isSaved = false;
            })
          )
        );

        const companySlugArgs = companyApi.util.selectCachedArgsForQuery(
          getState(),
          "getCompanyBySlug"
        );
        for (const slug of companySlugArgs) {
          patchResults.push(
            dispatch(
              companyApi.util.updateQueryData(
                "getCompanyBySlug",
                slug,
                (draft) => {
                  const target = draft.data?.openJobs?.find(
                    (item) => item._id === jobId
                  );
                  if (target) target.isSaved = false;
                }
              )
            )
          );
        }

        const savedJobArgs = applicationApi.util.selectCachedArgsForQuery(
          getState(),
          "getSavedJobs"
        );
        for (const args of savedJobArgs) {
          patchResults.push(
            dispatch(
              applicationApi.util.updateQueryData(
                "getSavedJobs",
                args,
                (draft) => {
                  if (draft.data) {
                    const prevLength = draft.data.length;
                    draft.data = draft.data.filter(
                      (item) => item.jobId?._id !== jobId
                    );
                    if (draft.meta && draft.data.length < prevLength) {
                      draft.meta.total = Math.max(0, draft.meta.total - 1);
                    }
                  }
                }
              )
            )
          );
        }

        try {
          await queryFulfilled;
        } catch {
          for (const patch of patchResults) {
            patch.undo();
          }
        }
      },
      invalidatesTags: [{ type: "SavedJob", id: "LIST" }, "SavedJob"],
    }),
  }),
});

export const {
  useApplyToJobMutation,
  useGetMyApplicationsQuery,
  useGetJobApplicationsQuery,
  useGetApplicationByIdQuery,
  useWithdrawApplicationMutation,
  useUpdateApplicationStageMutation,
  useAddApplicationNoteMutation,
  useLazyGetApplicationResumeSignedUrlQuery,
  useGetSavedJobsQuery,
  useSaveJobMutation,
  useUnsaveJobMutation,
} = applicationApi;
