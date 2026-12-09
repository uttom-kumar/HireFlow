"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  AlertCircle,
  ArrowLeft,
  FileSearch,
  List,
  Loader2,
  ShieldAlert,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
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
import { useGetJobApplicationsQuery } from "@/features/applications/applicationApi";
import { EmployerApplicationDialog } from "@/features/applications/components/EmployerApplicationDialog";
import { PipelineBoard } from "@/features/applications/components/PipelineBoard";
import { useGetJobByIdQuery } from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";

const PIPELINE_PAGE_LIMIT = 50;

export default function EmployerJobPipelinePage() {
  const params = useParams<{ id: string }>();
  const jobId = typeof params?.id === "string" ? params.id : "";

  const [page, setPage] = useState(1);
  const [selectedApplicationId, setSelectedApplicationId] = useState<
    string | null
  >(null);

  const { data: jobRes } = useGetJobByIdQuery(jobId, { skip: !jobId });

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetJobApplicationsQuery(
    {
      jobId,
      page,
      limit: PIPELINE_PAGE_LIMIT,
    },
    { skip: !jobId }
  );

  const errorStatus = (error as FetchBaseQueryError | undefined)?.status;

  if (!isLoading && errorStatus === 403) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <ShieldAlert className="size-6" />
            </div>
            <CardTitle className="text-xl">403 — Access Denied</CardTitle>
            <CardDescription className="mt-2 max-w-md">
              You do not have permission to view the hiring pipeline for
              another company&apos;s job posting.
            </CardDescription>
            <Button
              className="mt-6"
              nativeButton={false}
              render={<Link href="/employer/jobs" />}
            >
              <ArrowLeft className="size-4" />
              Back to My Jobs
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isLoading && (errorStatus === 404 || errorStatus === 400)) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <FileSearch className="size-6" />
            </div>
            <CardTitle className="text-xl">404 — Job Not Found</CardTitle>
            <CardDescription className="mt-2 max-w-md">
              This job posting does not exist or may have been deleted.
            </CardDescription>
            <Button
              className="mt-6"
              nativeButton={false}
              render={<Link href="/employer/jobs" />}
            >
              <ArrowLeft className="size-4" />
              Back to My Jobs
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const job = jobRes?.data;
  const applications = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? applications.length;

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/employer/jobs" />}
        >
          <ArrowLeft className="size-4" />
          Back to My Jobs
        </Button>

        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href={`/employer/jobs/${jobId}/applicants`} />}
        >
          <List className="size-4" />
          List view
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {job ? `${job.title} — Pipeline` : "Hiring Pipeline"}
            </h1>
            {job?.status && <StatusBadge status={job.status} />}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag and drop candidate cards across allowed stages, or click a card
            to review profile details.
          </p>
        </div>

        {isFetching && !isLoading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            Syncing
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="flex w-full gap-4 overflow-x-auto pb-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="w-64 shrink-0 space-y-3 rounded-xl border border-border bg-muted/30 p-3 sm:w-72"
            >
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load pipeline</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Failed to load pipeline board.")}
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
      ) : applications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-6" />
            </div>
            <CardTitle className="text-base">
              Ekhono kono applicant nei
            </CardTitle>
            <CardDescription className="mt-1 max-w-md">
              Candidates apply korle ekhane Kanban board e tader stage move
              korte parben.
            </CardDescription>
          </CardContent>
        </Card>
      ) : (
        <>
          {totalPages > 1 && (
            <Alert>
              <AlertCircle className="size-4" />
              <AlertTitle>Showing batch {page} of {totalPages}</AlertTitle>
              <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <span>
                  This job has {totalCount} applications. Showing up to{" "}
                  {PIPELINE_PAGE_LIMIT} per page.
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={page <= 1 || isFetching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={page >= totalPages || isFetching}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <PipelineBoard
            applications={applications}
            onSelectApplication={setSelectedApplicationId}
          />
        </>
      )}

      <EmployerApplicationDialog
        applicationId={selectedApplicationId}
        onOpenChange={(open) => {
          if (!open) setSelectedApplicationId(null);
        }}
      />
    </div>
  );
}
