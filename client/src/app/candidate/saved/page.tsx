"use client";

import { AlertCircle, Bookmark, Briefcase, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetSavedJobsQuery } from "@/features/applications/applicationApi";
import { JobCard } from "@/features/jobs/components/JobCard";
import { getApiErrorMessage } from "@/lib/apiClient";

const PAGE_LIMIT = 10;

export default function CandidateSavedJobsPage() {
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetSavedJobsQuery({
    page,
    limit: PAGE_LIMIT,
  });

  const savedItems = (response?.data ?? []).filter((item) =>
    Boolean(item.jobId)
  );
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? savedItems.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Saved Jobs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Jobs you bookmarked to review and apply to later.
          </p>
        </div>

        {isFetching && !isLoading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            Refreshing
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="space-y-3 pt-6">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : isError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load saved jobs</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Failed to fetch your saved jobs.")}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : savedItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Bookmark className="size-6" />
            </div>
            <CardTitle className="text-base">Kono job save korenni</CardTitle>
            <CardDescription className="mt-1 max-w-md">
              Open jobs dekhe bookmark icon e click korle shegulo ekhane save
              hobe.
            </CardDescription>
            <Button
              className="mt-5"
              nativeButton={false}
              render={<Link href="/jobs" />}
            >
              <Briefcase className="size-4" />
              Find Jobs
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {savedItems.map((item) => {
              const job = item.jobId!;
              const deadlineMs = new Date(job.deadline).getTime();
              const isExpired =
                nowMs !== null &&
                !Number.isNaN(deadlineMs) &&
                deadlineMs <= nowMs;
              const isUnavailable = job.status === "CLOSED" || isExpired;

              return (
                <JobCard
                  key={item._id}
                  job={{ ...job, isSaved: true }}
                  isUnavailable={isUnavailable}
                  showSaveLabel
                />
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Page {meta?.page ?? page} of {totalPages} ({totalCount} saved)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isFetching}
                onClick={() => setPage((prev) => prev + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
