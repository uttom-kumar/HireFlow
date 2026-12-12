import { baseApi } from "@/store/api/baseApi";
import type { ApiResponse } from "@/types/api.types";
import type {
  CheckoutSessionResponse,
  ISubscriptionSummary,
} from "@/types/payment.types";

export const paymentApi = baseApi.injectEndpoints({
  overrideExisting: process.env.NODE_ENV === "development",
  endpoints: (builder) => ({
    getMySubscription: builder.query<ApiResponse<ISubscriptionSummary>, void>({
      query: () => ({
        url: "/payments/subscription",
        method: "GET",
      }),
      providesTags: ["Subscription"],
    }),

    createCheckoutSession: builder.mutation<
      ApiResponse<CheckoutSessionResponse>,
      void
    >({
      query: () => ({
        url: "/payments/checkout",
        method: "POST",
      }),
    }),

    cancelMySubscription: builder.mutation<
      ApiResponse<ISubscriptionSummary>,
      void
    >({
      query: () => ({
        url: "/payments/cancel",
        method: "POST",
      }),
      invalidatesTags: ["Subscription"],
    }),
  }),
});

export const {
  useGetMySubscriptionQuery,
  useCreateCheckoutSessionMutation,
  useCancelMySubscriptionMutation,
} = paymentApi;
