"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { AlertCircle, Building2, Loader2, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetEmployerAnalyticsQuery } from "@/features/analytics/analyticsApi";
import { AnalyticsCharts } from "@/features/analytics/components/AnalyticsCharts";
import { AnalyticsStatCards } from "@/features/analytics/components/AnalyticsStatCards";
import { JobPerformanceSection } from "@/features/analytics/components/JobPerformanceSection";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { AnalyticsDays, AnalyticsJobSort } from "@/types/analytics.types";

const JOB_PAGE_LIMIT = 10;

export default function EmployerAnalyticsPage() {
  const [days, setDays] = useState<AnalyticsDays>(30);
  const [sort, setSort] = useState<AnalyticsJobSort>("applications");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetEmployerAnalyticsQuery(
      {
        days,
        sort,
        page,
        limit: JOB_PAGE_LIMIT,
      },
      { refetchOnMountOrArgChange: true }
    );

  const statusCode = (error as FetchBaseQueryError | undefined)?.status;
  const analytics = data?.data;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-8 w-40" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-xl" />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>

        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (isError && statusCode === 404) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Hiring Analytics
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track job views, application trends, and hiring conversion across
            your company.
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
              You need a company workspace before viewing hiring analytics.
              Create your company profile or accept a team invitation to get
              started.
            </CardDescription>
            <Button
              className="mt-5"
              nativeButton={false}
              render={<Link href="/employer/company" />}
            >
              <Plus className="size-4" />
              Go to Company Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !analytics) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Hiring Analytics
          </h1>
        </div>

        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Failed to load analytics</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(
                error,
                "Unable to load hiring analytics right now."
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Hiring Analytics
            </h1>
            <StatusBadge status={analytics.company.verifyStatus} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Pipeline performance and application insights for{" "}
            {analytics.company.name}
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

      <AnalyticsStatCards
        overview={analytics.overview}
        outcomes={analytics.outcomes}
      />

      <AnalyticsCharts
        days={analytics.days}
        applicationsOverTime={analytics.applicationsOverTime}
        funnel={analytics.funnel}
        outcomes={analytics.outcomes}
      />

      <JobPerformanceSection
        jobs={analytics.jobPerformance}
        meta={analytics.jobsMeta}
        sort={sort}
        isFetching={isFetching}
        onSortChange={(nextSort) => {
          setSort(nextSort);
          setPage(1);
        }}
        onPageChange={(nextPage) => setPage(nextPage)}
      />
    </div>
  );
}
