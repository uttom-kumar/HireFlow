import crypto from "node:crypto";
import httpStatus from "http-status-codes";
import mongoose, { Types } from "mongoose";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/appError";
import { Company } from "../companies/company.model";
import { CompanyRole, MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { JobStatus } from "../jobs/job.interface";
import { Job } from "../jobs/job.model";
import { User } from "../users/user.model";
import {
  PLAN_JOB_LIMITS,
  PRO_PLAN_CURRENCY,
  PRO_PLAN_DURATION_DAYS,
  PRO_PLAN_PRICE_BDT,
} from "./payment.constants";
import {
  PaymentTransaction,
  PaymentTransactionStatus,
} from "./paymentTransaction.model";
import {
  getSslCommerzConfig,
  initiateSslCommerzSession,
  isSslCommerzConfigured,
  validateSslCommerzPayment,
} from "./sslcommerz.client";
import {
  SubscriptionPlan,
  SubscriptionStatus,
} from "./subscription.interface";
import { Subscription } from "./subscription.model";

const getEmployerCompanyMembership = async (
  userId: string,
  requireOwner = false
) => {
  const filter: Record<string, unknown> = {
    userId,
    status: MembershipStatus.ACTIVE,
  };
  if (requireOwner) {
    filter.role = CompanyRole.OWNER;
  }

  const membership = await Membership.findOne(filter).lean();
  if (membership) {
    return membership;
  }

  if (requireOwner) {
    const anyActive = await Membership.exists({
      userId,
      status: MembershipStatus.ACTIVE,
    });
    if (anyActive) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "Only the company owner can manage billing and subscriptions."
      );
    }
  }

  throw new AppError(
    httpStatus.NOT_FOUND,
    "No active company found. Create a company first."
  );
};

const getCompanySubscriptionSummary = async (
  companyId: string | Types.ObjectId
) => {
  const companyObjectId = new Types.ObjectId(companyId.toString());
  const [sub, activePublishedJobs] = await Promise.all([
    Subscription.findOne({ companyId: companyObjectId }).lean(),
    Job.countDocuments({
      companyId: companyObjectId,
      status: JobStatus.PUBLISHED,
    }),
  ]);

  const now = new Date();
  const isProActive = Boolean(
    sub &&
      sub.plan === SubscriptionPlan.PRO &&
      sub.status === SubscriptionStatus.ACTIVE &&
      (!sub.expiresAt || new Date(sub.expiresAt) > now)
  );

  const effectivePlan = isProActive
    ? SubscriptionPlan.PRO
    : SubscriptionPlan.FREE;
  const effectiveStatus = isProActive
    ? SubscriptionStatus.ACTIVE
    : sub &&
        sub.plan === SubscriptionPlan.PRO &&
        sub.expiresAt &&
        new Date(sub.expiresAt) <= now
      ? SubscriptionStatus.EXPIRED
      : (sub?.status ?? SubscriptionStatus.ACTIVE);

  const jobLimit = isProActive
    ? (sub?.jobLimit ?? PLAN_JOB_LIMITS[SubscriptionPlan.PRO])
    : PLAN_JOB_LIMITS[SubscriptionPlan.FREE];

  return {
    companyId: companyObjectId.toString(),
    plan: effectivePlan,
    status: effectiveStatus,
    jobLimit,
    activePublishedJobs,
    remainingSlots: Math.max(0, jobLimit - activePublishedJobs),
    expiresAt: isProActive ? (sub?.expiresAt ?? null) : null,
    priceBdt: PRO_PLAN_PRICE_BDT,
    currency: PRO_PLAN_CURRENCY,
    sslcommerzConfigured: isSslCommerzConfigured(),
    isSandbox: !getSslCommerzConfig().isLive,
  };
};

const enforceCompanyJobPublishLimit = async (
  companyId: string | Types.ObjectId
) => {
  const summary = await getCompanySubscriptionSummary(companyId);

  if (summary.activePublishedJobs >= summary.jobLimit) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      `Your ${summary.plan} plan limit (${summary.jobLimit} active published jobs) has been reached. Close an existing job or upgrade to PRO.`
    );
  }
};

const getMySubscription = async (userId: string) => {
  const membership = await getEmployerCompanyMembership(userId, false);
  return getCompanySubscriptionSummary(membership.companyId);
};

const activateProSubscription = async ({
  companyId,
  providerRef,
  expiresAt,
  updatedBy,
}: {
  companyId: string;
  providerRef: string;
  expiresAt: Date;
  updatedBy?: string;
}) => {
  if (!mongoose.Types.ObjectId.isValid(companyId)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid company ID.");
  }

  return Subscription.findOneAndUpdate(
    { companyId: new Types.ObjectId(companyId) },
    {
      $set: {
        plan: SubscriptionPlan.PRO,
        status: SubscriptionStatus.ACTIVE,
        jobLimit: PLAN_JOB_LIMITS[SubscriptionPlan.PRO],
        expiresAt,
        providerRef,
        ...(updatedBy && mongoose.Types.ObjectId.isValid(updatedBy)
          ? { updatedBy: new Types.ObjectId(updatedBy) }
          : {}),
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  ).lean();
};

const createCheckoutSession = async (
  userId: string,
  requestOrigin: string
) => {
  const membership = await getEmployerCompanyMembership(userId, true);

  if (!isSslCommerzConfigured()) {
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      "SSLCommerz sandbox is not configured on the server."
    );
  }

  const currentSummary = await getCompanySubscriptionSummary(
    membership.companyId
  );
  if (currentSummary.plan === SubscriptionPlan.PRO) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Your company already has an active PRO subscription."
    );
  }

  const [company, user] = await Promise.all([
    Company.findById(membership.companyId).select("name location").lean(),
    User.findById(userId).select("name email phone").lean(),
  ]);

  if (!company || !user) {
    throw new AppError(httpStatus.NOT_FOUND, "Company or user not found.");
  }

  const tranId = `HF_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const transaction = await PaymentTransaction.create({
    tranId,
    companyId: membership.companyId,
    initiatedBy: new Types.ObjectId(userId),
    amount: PRO_PLAN_PRICE_BDT,
    currency: PRO_PLAN_CURRENCY,
    status: PaymentTransactionStatus.PENDING,
  });

  const backendBase = (
    process.env.BACKEND_URL?.trim() ||
    envVars.BACKEND_URL ||
    requestOrigin
  ).replace(/\/+$/, "");

  try {
    const initRes = await initiateSslCommerzSession({
      tranId,
      amount: PRO_PLAN_PRICE_BDT,
      currency: PRO_PLAN_CURRENCY,
      companyId: membership.companyId.toString(),
      companyName: company.name,
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone,
      customerLocation: company.location,
      successUrl: `${backendBase}/api/v1/payments/sslcommerz/success`,
      failUrl: `${backendBase}/api/v1/payments/sslcommerz/fail`,
      cancelUrl: `${backendBase}/api/v1/payments/sslcommerz/cancel`,
      ipnUrl: `${backendBase}/api/v1/payments/sslcommerz/ipn`,
    });

    if (initRes.status !== "SUCCESS" || !initRes.GatewayPageURL) {
      transaction.status = PaymentTransactionStatus.FAILED;
      await transaction.save();
      throw new AppError(
        httpStatus.BAD_GATEWAY,
        initRes.failedreason || "Failed to initiate SSLCommerz payment session."
      );
    }

    return {
      tranId,
      gatewayUrl: initRes.GatewayPageURL,
    };
  } catch (error) {
    if (transaction.status === PaymentTransactionStatus.PENDING) {
      transaction.status = PaymentTransactionStatus.FAILED;
      await transaction.save();
    }
    if (error instanceof AppError) throw error;
    throw new AppError(
      httpStatus.BAD_GATEWAY,
      error instanceof Error
        ? error.message
        : "Failed to initiate SSLCommerz payment session."
    );
  }
};

const verifyAndActivateTransaction = async ({
  tranId,
  valId,
}: {
  tranId?: string;
  valId?: string;
}): Promise<boolean> => {
  if (!tranId || !valId || !isSslCommerzConfigured()) {
    return false;
  }

  const transaction = await PaymentTransaction.findOne({ tranId });
  if (!transaction) {
    return false;
  }

  if (transaction.status === PaymentTransactionStatus.PAID) {
    return true;
  }

  try {
    const validated = await validateSslCommerzPayment(valId);
    const isValidStatus =
      validated.status === "VALID" || validated.status === "VALIDATED";
    const matchesTranId = validated.tran_id === transaction.tranId;
    const paidAmount = Number(validated.amount ?? 0);
    const matchesAmount =
      Number.isFinite(paidAmount) && paidAmount >= transaction.amount;
    const matchesCurrency =
      !validated.currency || validated.currency === transaction.currency;

    if (!isValidStatus || !matchesTranId || !matchesAmount || !matchesCurrency) {
      if (transaction.status === PaymentTransactionStatus.PENDING) {
        transaction.status = PaymentTransactionStatus.FAILED;
        await transaction.save();
      }
      return false;
    }

    transaction.status = PaymentTransactionStatus.PAID;
    transaction.valId = valId;
    transaction.bankTranId = validated.bank_tran_id ?? "";
    transaction.cardType = validated.card_type ?? "";
    await transaction.save();

    await activateProSubscription({
      companyId: transaction.companyId.toString(),
      providerRef: transaction.tranId,
      expiresAt: new Date(
        Date.now() + PRO_PLAN_DURATION_DAYS * 24 * 60 * 60 * 1000
      ),
      updatedBy: transaction.initiatedBy.toString(),
    });

    return true;
  } catch {
    return false;
  }
};

const getBillingRedirectBase = () =>
  `${envVars.FRONTEND_URL.replace(/\/+$/, "")}/employer/billing`;

const handleSslCommerzSuccess = async (payload: {
  tran_id?: string;
  val_id?: string;
}) => {
  const verified = await verifyAndActivateTransaction({
    tranId: payload.tran_id,
    valId: payload.val_id,
  });

  const base = getBillingRedirectBase();
  if (!verified) {
    return { redirectUrl: `${base}?status=failed` };
  }

  return {
    redirectUrl: `${base}?status=success&tran_id=${encodeURIComponent(
      payload.tran_id ?? ""
    )}`,
  };
};

const handleSslCommerzFailOrCancel = async (
  tranId: string | undefined,
  outcome: "FAILED" | "CANCELLED"
) => {
  if (tranId) {
    await PaymentTransaction.findOneAndUpdate(
      { tranId, status: PaymentTransactionStatus.PENDING },
      {
        $set: {
          status:
            outcome === "CANCELLED"
              ? PaymentTransactionStatus.CANCELLED
              : PaymentTransactionStatus.FAILED,
        },
      }
    );
  }

  const base = getBillingRedirectBase();
  const statusQuery = outcome === "CANCELLED" ? "cancelled" : "failed";
  return {
    redirectUrl: `${base}?status=${statusQuery}`,
  };
};

const handleSslCommerzIpn = async (payload: {
  tran_id?: string;
  val_id?: string;
}) => {
  const verified = await verifyAndActivateTransaction({
    tranId: payload.tran_id,
    valId: payload.val_id,
  });

  return { received: true, verified };
};

const cancelMySubscription = async (userId: string) => {
  const membership = await getEmployerCompanyMembership(userId, true);
  const sub = await Subscription.findOne({ companyId: membership.companyId });

  if (!sub || sub.plan !== SubscriptionPlan.PRO) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "No active PRO subscription found to cancel."
    );
  }

  sub.plan = SubscriptionPlan.FREE;
  sub.status = SubscriptionStatus.CANCELLED;
  sub.jobLimit = PLAN_JOB_LIMITS[SubscriptionPlan.FREE];
  sub.expiresAt = null;
  sub.updatedBy = new Types.ObjectId(userId);
  await sub.save();

  return getCompanySubscriptionSummary(membership.companyId);
};

export const PaymentServices = {
  getCompanySubscriptionSummary,
  enforceCompanyJobPublishLimit,
  getMySubscription,
  createCheckoutSession,
  handleSslCommerzSuccess,
  handleSslCommerzFailOrCancel,
  handleSslCommerzIpn,
  cancelMySubscription,
};
