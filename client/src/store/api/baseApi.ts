import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "@/lib/apiClient";

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "User",
    "Company",
    "CompanyTeam",
    "CompanyInvitation",
    "Job",
    "JobMatch",
    "Application",
    "Interview",
    "Notification",
    "AdminUsers",
    "CandidateProfile",
    "SavedJob",
    "Analytics",
  ],
  endpoints: () => ({}),
});
