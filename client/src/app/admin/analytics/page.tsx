"use client";

import {
  AlertCircle,
  Briefcase,
  Building2,
  FileText,
  Loader2,
  RefreshCw,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetAdminAnalyticsOverviewQuery } from "@/features/analytics/analyticsApi";
import { ApplicationsTrendChart } from "@/features/analytics/components/ApplicationsTrendChart";
import { CategoryDistributionChart } from "@/features/analytics/components/CategoryDistributionChart";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { AnalyticsDays } from "@/types/analytics.types";

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState<AnalyticsDays>(30);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetAdminAnalyticsOverviewQuery(
      { days },
      { refetchOnMountOrArgChange: true }
    );

  const analytics = data?.data;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-8 w-40" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-80 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !analytics) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Platform Analytics
          </h1>
        </div>

        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Failed to load platform analytics</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(
                error,
                "Unable to load platform overview analytics right now."
              )}
            </span>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Users",
      value: analytics.users.total.toLocaleString(),
      helper: `${analytics.users.byRole.CANDIDATE} candidates · ${analytics.users.byRole.EMPLOYER} employers`,
      icon: Users,
    },
    {
      label: "Companies",
      value: analytics.companies.total.toLocaleString(),
      helper: `${analytics.companies.byStatus.APPROVED} approved · ${analytics.companies.byStatus.PENDING} pending`,
      icon: Building2,
    },
    {
      label: "Total Jobs",
      value: analytics.jobs.total.toLocaleString(),
      helper: `${analytics.jobs.byStatus.PUBLISHED} published · ${analytics.jobs.byModeration.HIDDEN} hidden`,
      icon: Briefcase,
    },
    {
      label: "Applications",
      value: analytics.applications.total.toLocaleString(),
      helper: `${analytics.jobs.totalViews.toLocaleString()} total job views`,
      icon: FileText,
    },
  ];

  const userRoleItems = [
    { label: "Candidates", count: analytics.users.byRole.CANDIDATE },
    { label: "Employers", count: analytics.users.byRole.EMPLOYER },
    { label: "Admins", count: analytics.users.byRole.SUPER_ADMIN },
  ];

  const companyStatusItems = [
    { label: "Approved", count: analytics.companies.byStatus.APPROVED },
    { label: "Pending", count: analytics.companies.byStatus.PENDING },
    { label: "Rejected", count: analytics.companies.byStatus.REJECTED },
  ];

  const jobStatusItems = [
    { label: "Published", count: analytics.jobs.byStatus.PUBLISHED },
    { label: "Draft", count: analytics.jobs.byStatus.DRAFT },
    { label: "Closed", count: analytics.jobs.byStatus.CLOSED },
    { label: "Hidden", count: analytics.jobs.byModeration.HIDDEN },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Platform Analytics
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            System-wide overview across users, companies, job moderation, and
            applications.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isFetching && (
            <Loader2
              className="size-4 animate-spin text-muted-foreground"
              aria-label="Refreshing analytics"
            />
          )}
          <Tabs
            value={String(days)}
            onValueChange={(value) => {
              const parsed = Number(value);
              if (parsed === 7 || parsed === 30 || parsed === 90) {
                setDays(parsed);
              }
            }}
          >
            <TabsList>
              <TabsTrigger value="7">7d</TabsTrigger>
              <TabsTrigger value="30">30d</TabsTrigger>
              <TabsTrigger value="90">90d</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="min-w-0">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {item.value}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.helper}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ApplicationsTrendChart
          days={analytics.days}
          applicationsOverTime={analytics.applicationsOverTime}
          description={`Platform-wide daily applications over the last ${analytics.days} days`}
          emptyDescription="Once candidates apply to jobs across the platform, daily trends will appear here."
        />

        <CategoryDistributionChart
          title="Users by Role"
          description="Registered non-deleted platform accounts by role"
          icon={<Users className="size-4 text-muted-foreground" />}
          items={userRoleItems}
          seriesLabel="Users"
          emptyTitle="No users yet"
          emptyDescription="User distribution will appear here as accounts register."
          footer={
            <>
              <span>Account status:</span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <StatusBadge status="ACTIVE" />
                  <span className="font-semibold text-foreground">
                    {analytics.users.byStatus.ACTIVE}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <StatusBadge status="BLOCKED" />
                  <span className="font-semibold text-foreground">
                    {analytics.users.byStatus.BLOCKED}
                  </span>
                </span>
              </div>
            </>
          }
        />

        <CategoryDistributionChart
          title="Companies by Verification Status"
          description="Employer organizations across approval stages"
          icon={<Building2 className="size-4 text-muted-foreground" />}
          items={companyStatusItems}
          seriesLabel="Companies"
          emptyTitle="No companies yet"
          emptyDescription="Companies created by employers will appear here."
          footer={
            <>
              <span>Pending review: {analytics.companies.byStatus.PENDING}</span>
              <Button
                variant="link"
                size="xs"
                nativeButton={false}
                render={<Link href="/admin/companies" />}
              >
                Review Companies
              </Button>
            </>
          }
        />

        <CategoryDistributionChart
          title="Jobs by Status & Moderation"
          description="Job lifecycle counts including admin-hidden postings"
          icon={<Briefcase className="size-4 text-muted-foreground" />}
          items={jobStatusItems}
          seriesLabel="Jobs"
          emptyTitle="No jobs posted yet"
          emptyDescription="Platform job statuses and moderation counts will appear here."
          footer={
            <>
              <span>Moderation:</span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <StatusBadge status="ACTIVE" />
                  <span className="font-semibold text-foreground">
                    {analytics.jobs.byModeration.ACTIVE}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <StatusBadge status="HIDDEN" />
                  <span className="font-semibold text-foreground">
                    {analytics.jobs.byModeration.HIDDEN}
                  </span>
                </span>
              </div>
            </>
          }
        />
      </div>
    </div>
  );
}
