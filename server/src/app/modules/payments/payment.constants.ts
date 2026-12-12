import { SubscriptionPlan } from "./subscription.interface";

export const PLAN_JOB_LIMITS: Record<SubscriptionPlan, number> = {
  [SubscriptionPlan.FREE]: 3,
  [SubscriptionPlan.PRO]: 25,
};

export const PRO_PLAN_PRICE_BDT = 1500;
export const PRO_PLAN_CURRENCY = "BDT";
export const PRO_PLAN_DURATION_DAYS = 30;
