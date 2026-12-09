import {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react";
import { clearAuth } from "@/features/auth/authSlice";
import { ApiErrorResponse } from "@/types/api.types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: "include",
});

const AUTH_NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/refresh-token",
  "/user/register",
];

let refreshPromise: Promise<boolean> | null = null;

const getRequestUrl = (args: string | FetchArgs): string =>
  typeof args === "string" ? args : args.url;

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  const requestUrl = getRequestUrl(args);

  const shouldTryRefresh =
    result.error?.status === 401 &&
    !AUTH_NO_REFRESH_PATHS.some((path) => requestUrl.startsWith(path));

  if (!shouldTryRefresh) {
    return result;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshResult = await rawBaseQuery(
        { url: "/auth/refresh-token", method: "POST" },
        api,
        extraOptions
      );
      return !refreshResult.error;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  const refreshed = await refreshPromise;

  if (refreshed) {
    result = await rawBaseQuery(args, api, extraOptions);
  } else {
    api.dispatch(clearAuth());
  }

  return result;
};

export const getApiErrorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string => {
  if (!error || typeof error !== "object") {
    return fallback;
  }

  const fetchError = error as FetchBaseQueryError;
  if ("data" in fetchError && fetchError.data && typeof fetchError.data === "object") {
    const apiError = fetchError.data as Partial<ApiErrorResponse>;
    if (apiError.errorSources?.length) {
      return apiError.errorSources[0].message || apiError.message || fallback;
    }
    if (apiError.message) {
      return apiError.message;
    }
  }

  if ("message" in error && typeof (error as { message?: unknown }).message === "string") {
    return (error as { message: string }).message;
  }

  return fallback;
};
