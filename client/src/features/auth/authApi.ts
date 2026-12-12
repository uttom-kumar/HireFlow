import { cleanupPushOnLogout } from "@/lib/webPush";
import { baseApi } from "@/store/api/baseApi";
import { ApiResponse } from "@/types/api.types";
import {
  ChangePasswordRequest,
  IUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  ResetPasswordRequest,
  SendOtpRequest,
  UpdateProfileRequest,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from "@/types/auth.types";
import { clearAuth, setUser } from "./authSlice";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<ApiResponse<IUser>, RegisterRequest>({
      query: (body) => ({
        url: "/user/register",
        method: "POST",
        body,
      }),
    }),

    login: builder.mutation<ApiResponse<LoginResponse>, LoginRequest>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data.data?.user) {
            dispatch(setUser(data.data.user));
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["User"],
    }),

    logout: builder.mutation<ApiResponse<null>, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await cleanupPushOnLogout();
        try {
          await queryFulfilled;
        } finally {
          dispatch(clearAuth());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),

    getMe: builder.query<ApiResponse<IUser>, void>({
      query: () => "/user/getme",
      providesTags: ["User"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data.data) {
            dispatch(setUser(data.data));
          } else {
            dispatch(clearAuth());
          }
        } catch {
          dispatch(clearAuth());
        }
      },
    }),

    updateProfile: builder.mutation<
      ApiResponse<IUser>,
      UpdateProfileRequest | FormData
    >({
      query: (body) => ({
        url: "/user/update-profile",
        method: "PATCH",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data.data) {
            dispatch(setUser(data.data));
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["User"],
    }),

    deleteAvatar: builder.mutation<ApiResponse<IUser>, void>({
      query: () => ({
        url: "/user/avatar",
        method: "DELETE",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data.data) {
            dispatch(setUser(data.data));
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["User"],
    }),

    changePassword: builder.mutation<ApiResponse<null>, ChangePasswordRequest>({
      query: (body) => ({
        url: "/auth/change-password",
        method: "POST",
        body,
      }),
    }),

    sendOtp: builder.mutation<ApiResponse<null>, SendOtpRequest>({
      query: (body) => ({
        url: "/auth/send-otp",
        method: "POST",
        body,
      }),
    }),

    verifyOtp: builder.mutation<
      ApiResponse<VerifyOtpResponse>,
      VerifyOtpRequest
    >({
      query: (body) => ({
        url: "/auth/otp-verified",
        method: "POST",
        body,
      }),
    }),

    resetPassword: builder.mutation<ApiResponse<null>, ResetPasswordRequest>({
      query: (body) => ({
        url: "/auth/password-reset",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useUpdateProfileMutation,
  useDeleteAvatarMutation,
  useChangePasswordMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
  useResetPasswordMutation,
} = authApi;
