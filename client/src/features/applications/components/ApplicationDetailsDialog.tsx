"use client";

import {
  AlertCircle,
  Building2,
  Calendar,
  Clock,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetApplicationByIdQuery } from "@/features/applications/applicationApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import type {
  IApplicationCompanySummary,
  IApplicationJobSummary,
} from "@/types/application.types";

interface ApplicationDetailsDialogProps {
  applicationId: string | null;
  onOpenChange: (open: boolean) => void;
}

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getJobSummary(
  jobId: string | IApplicationJobSummary
): IApplicationJobSummary | null {
  return typeof jobId === "string" ? null : jobId;
}

function getCompanySummary(
  companyId: string | IApplicationCompanySummary
): IApplicationCompanySummary | null {
  return typeof companyId === "string" ? null : companyId;
}

export function ApplicationDetailsDialog({
  applicationId,
  onOpenChange,
}: ApplicationDetailsDialogProps) {
  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetApplicationByIdQuery(applicationId ?? "", {
    skip: !applicationId,
  });

  const application = response?.data;
  const job = application ? getJobSummary(application.jobId) : null;
  const company = application ? getCompanySummary(application.companyId) : null;

  return (
    <Dialog open={Boolean(applicationId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {job?.title ?? "Application Details"}
          </DialogTitle>
          <DialogDescription>
            {company?.name
              ? `${company.name} — Stage history and submission details`
              : "Track every stage update for your application."}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : isError || !application ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Unable to load details</AlertTitle>
            <AlertDescription className="mt-2 flex items-center justify-between gap-2">
              <span>
                {getApiErrorMessage(
                  error,
                  "Could not fetch application timeline."
                )}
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
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3">
              <div className="space-y-1">
                {company && (
                  <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    <Building2 className="size-3.5 text-muted-foreground" />
                    <Link
                      href={`/companies/${company.slug}`}
                      className="hover:text-primary hover:underline"
                    >
                      {company.name}
                    </Link>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="size-3.5" />
                  Applied on {formatDateTime(application.createdAt)}
                </div>
              </div>

              <StatusBadge status={application.stage} />
            </div>

            {job && (
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={`/jobs/${job._id}`} />}
                >
                  View Job Posting
                </Button>
              </div>
            )}

            {application.coverLetter && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">
                  Your Cover Letter
                </h3>
                <p className="rounded-lg border border-border bg-muted/20 p-3 text-sm whitespace-pre-line text-foreground/90">
                  {application.coverLetter}
                </p>
              </div>
            )}

            <Separator />

            <div className="space-y-3">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Clock className="size-4 text-primary" />
                Stage History Timeline
              </h3>

              {application.history.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No stage history recorded yet.
                </p>
              ) : (
                <ol className="space-y-3 border-l-2 border-border pl-4">
                  {application.history.map((entry, index) => (
                    <li
                      key={`${entry.stage}-${entry.at}-${index}`}
                      className="relative space-y-1"
                    >
                      <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-primary" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={entry.stage} />
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(entry.at)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-xs text-muted-foreground">
                          {entry.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
