"use client";

import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { JobForm } from "@/features/jobs/components/JobForm";
import { useGetJobByIdQuery } from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";

export default function EditEmployerJobPage() {
  const params = useParams<{ id: string }>();
  const jobId = typeof params?.id === "string" ? params.id : "";

  const {
    data: jobRes,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetJobByIdQuery(jobId, {
    skip: !jobId,
  });

  const job = jobRes?.data;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/employer/jobs" />}
        >
          <ArrowLeft className="size-4" />
          Back to My Jobs
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : isError || !job ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load job</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Job details could not be loaded.")}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <JobForm job={job} />
      )}
    </div>
  );
}
