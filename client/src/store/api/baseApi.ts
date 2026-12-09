import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "@/lib/apiClient";

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "User",
    "Company",
    "Job",
    "Application",
    "Notification",
    "AdminUsers",
    "CandidateProfile",
    "SavedJob",
  ],
  endpoints: () => ({}),
});
