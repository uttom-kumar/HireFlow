"use client";

import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMyCompanyQuery } from "@/features/company/companyApi";
import {
  useCancelMySubscriptionMutation,
  useCreateCheckoutSessionMutation,
  useGetMySubscriptionQuery,
} from "@/features/payments/paymentApi";
import { getApiErrorMessage } from "@/lib/apiClient";

const FREE_FEATURES = [
  "Up to 3 active published jobs",
  "Unlimited draft & closed jobs",
  "Drag-and-drop Kanban hiring pipeline",
  "Interview scheduling & real-time chat",
];

const PRO_FEATURES = [
  "Up to 25 active published jobs",
  "Everything in Free plan included",
  "30-day PRO quota expansion",
  "Instant slot unlock after payment",
];

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function EmployerBillingPage() {
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get("status");
  const tranId = searchParams.get("tran_id");

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  const { data: companyRes, isLoading: isCompanyLoading } =
    useGetMyCompanyQuery();
  const company = companyRes?.data;
  const isOwner = company?.myRole === "OWNER";

  const {
    data: subRes,
    isLoading: isSubLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetMySubscriptionQuery(undefined, {
    skip: !company,
  });

  const [createCheckout, { isLoading: isStartingCheckout }] =
    useCreateCheckoutSessionMutation();
  const [cancelSubscription, { isLoading: isCancelling }] =
    useCancelMySubscriptionMutation();

  useEffect(() => {
    if (paymentStatus === "success" && company) {
      void refetch();
    }
  }, [company, paymentStatus, refetch]);

  const subscription = subRes?.data;

  const handleUpgrade = async () => {
    try {
      const res = await createCheckout().unwrap();
      const gatewayUrl = res.data?.gatewayUrl;
      if (!gatewayUrl) {
        toast.error("Could not obtain SSLCommerz payment gateway URL.");
        return;
      }
      window.location.href = gatewayUrl;
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to initiate SSLCommerz payment.")
      );
    }
  };

  const handleConfirmCancel = async () => {
    try {
      await cancelSubscription().unwrap();
      setCancelDialogOpen(false);
      toast.success("Subscription downgraded to FREE plan.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to cancel subscription."));
    }
  };

  if (isCompanyLoading || (company && isSubLoading)) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Billing &amp; Plan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your company subscription and active job posting quota.
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Building2 className="size-6" />
            </div>
            <CardTitle className="text-base">
              Create your company profile first
            </CardTitle>
            <CardDescription className="mt-1 max-w-md">
              Subscription plans are linked to your company workspace. Create a
              company before managing billing.
            </CardDescription>
            <Button
              className="mt-5"
              nativeButton={false}
              render={<Link href="/employer/company" />}
            >
              Go to Company Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !subscription) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertTitle>Unable to load subscription details</AlertTitle>
        <AlertDescription className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span>
            {getApiErrorMessage(error, "Failed to fetch billing details.")}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const usagePercentage = Math.min(
    100,
    Math.round(
      (subscription.activePublishedJobs / Math.max(1, subscription.jobLimit)) *
        100
    )
  );
  const isPro = subscription.plan === "PRO";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Billing &amp; Plan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage active job posting quota and SSLCommerz sandbox subscription
            for {company.name}.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          {isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          <span>Refresh</span>
        </Button>
      </div>

      {paymentStatus === "success" && (
        <Alert>
          <CheckCircle2 className="size-4 text-emerald-600" />
          <AlertTitle>Payment Verified</AlertTitle>
          <AlertDescription>
            Your PRO subscription has been activated via SSLCommerz
            {tranId ? ` (Ref: ${tranId})` : ""}. You can now keep up to 25 active
            published jobs.
          </AlertDescription>
        </Alert>
      )}

      {paymentStatus === "failed" && (
        <Alert variant="destructive">
          <XCircle className="size-4" />
          <AlertTitle>Payment Failed</AlertTitle>
          <AlertDescription>
            Your SSLCommerz payment could not be completed or verified. No
            changes were made to your plan.
          </AlertDescription>
        </Alert>
      )}

      {paymentStatus === "cancelled" && (
        <Alert>
          <AlertCircle className="size-4" />
          <AlertTitle>Checkout Cancelled</AlertTitle>
          <AlertDescription>
            You cancelled the SSLCommerz checkout session. You can upgrade
            anytime.
          </AlertDescription>
        </Alert>
      )}

      {!isOwner && (
        <Alert>
          <ShieldCheck className="size-4" />
          <AlertTitle>Recruiter View (Read-only)</AlertTitle>
          <AlertDescription>
            Only the company owner can upgrade or cancel the subscription plan.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="size-4 text-primary" />
                Current Plan Overview
              </CardTitle>
              <CardDescription>
                {isPro && subscription.expiresAt
                  ? `Active until ${formatDate(subscription.expiresAt)}`
                  : "Standard company posting quota"}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {subscription.isSandbox && (
                <Badge variant="outline">SSLCommerz Sandbox</Badge>
              )}
              <Badge variant={isPro ? "default" : "secondary"}>
                {subscription.plan} Plan
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={usagePercentage}>
            <ProgressLabel>
              Active Published Jobs ({subscription.activePublishedJobs} /{" "}
              {subscription.jobLimit})
            </ProgressLabel>
            <ProgressValue />
          </Progress>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {subscription.remainingSlots > 0
                ? `${subscription.remainingSlots} publishing slot(s) remaining`
                : "Active published job limit reached — close a job or upgrade to PRO"}
            </span>
            <Link
              href="/employer/jobs"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Manage My Jobs
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={!isPro ? "border-primary/60" : undefined}>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-lg">Free Plan</CardTitle>
              {!isPro && <Badge variant="secondary">Current Plan</Badge>}
            </div>
            <CardDescription>
              <span className="text-2xl font-bold text-foreground">৳0</span>
              <span className="text-xs text-muted-foreground"> / month</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {FREE_FEATURES.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            {isPro && isOwner ? (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={isCancelling}
                onClick={() => setCancelDialogOpen(true)}
              >
                Downgrade to Free
              </Button>
            ) : (
              <Button type="button" variant="outline" className="w-full" disabled>
                {!isPro ? "Active Plan" : "Default Plan"}
              </Button>
            )}
          </CardFooter>
        </Card>

        <Card className={isPro ? "border-primary" : undefined}>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-1.5 text-lg">
                <Sparkles className="size-4 text-primary" />
                Pro Plan
              </CardTitle>
              {isPro && <Badge>Current Plan</Badge>}
            </div>
            <CardDescription>
              <span className="text-2xl font-bold text-foreground">
                ৳{subscription.priceBdt.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground">
                {" "}
                {subscription.currency} / 30 days
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {PRO_FEATURES.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            {isPro ? (
              isOwner ? (
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full"
                  disabled={isCancelling}
                  onClick={() => setCancelDialogOpen(true)}
                >
                  Cancel Pro Subscription
                </Button>
              ) : (
                <Button type="button" className="w-full" disabled>
                  Active Pro Plan
                </Button>
              )
            ) : (
              <>
                <Button
                  type="button"
                  className="w-full"
                  disabled={
                    !isOwner ||
                    !subscription.sslcommerzConfigured ||
                    isStartingCheckout
                  }
                  onClick={handleUpgrade}
                >
                  {isStartingCheckout ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CreditCard className="size-4" />
                  )}
                  <span>Upgrade with SSLCommerz</span>
                </Button>
                {!subscription.sslcommerzConfigured && (
                  <p className="text-center text-xs text-muted-foreground">
                    SSLCommerz sandbox keys are not configured on the server yet.
                  </p>
                )}
              </>
            )}
          </CardFooter>
        </Card>
      </div>

      <AlertDialog
        open={cancelDialogOpen}
        onOpenChange={(open) => {
          if (!open && !isCancelling) setCancelDialogOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Pro Subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              Your active published job limit will immediately revert to the
              Free plan limit (3 active published jobs). Existing published jobs
              stay live, but you will not be able to publish new ones above the
              limit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>
              Keep Pro
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isCancelling}
              onClick={handleConfirmCancel}
            >
              {isCancelling && <Loader2 className="size-4 animate-spin" />}
              Confirm Cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
