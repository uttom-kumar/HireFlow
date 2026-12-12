export type SubscriptionPlan = "FREE" | "PRO";
export type SubscriptionStatus = "ACTIVE" | "EXPIRED" | "CANCELLED" | "PAST_DUE";

export interface ISubscriptionSummary {
  companyId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  jobLimit: number;
  activePublishedJobs: number;
  remainingSlots: number;
  expiresAt: string | null;
  priceBdt: number;
  currency: string;
  sslcommerzConfigured: boolean;
  isSandbox: boolean;
}

export interface CheckoutSessionResponse {
  tranId: string;
  gatewayUrl: string;
}
