"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/shared/StatusBadge";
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
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetMyCompanyQuery } from "@/features/company/companyApi";
import {
  useDeleteJobMutation,
  useGetMyCompanyJobsQuery,
  useUpdateJobStatusMutation,
} from "@/features/jobs/jobApi";
import { useGetMySubscriptionQuery } from "@/features/payments/paymentApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { IJob, JobStatus } from "@/types/job.types";

type JobStatusTab = "ALL" | JobStatus;

type PendingAction =
  | { kind: "PUBLISH"; job: IJob }
  | { kind: "CLOSE"; job: IJob }
  | { kind: "DELETE"; job: IJob };

const PAGE_LIMIT = 10;

const STATUS_TABS: Array<{ value: JobStatusTab; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "CLOSED", label: "Closed" },
];

const JOB_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "Full Time",
  PART_TIME: "Part Time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

const WORK_MODE_LABELS: Record<string, string> = {
  ONSITE: "Onsite",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};

function isJobStatusTab(value: unknown): value is JobStatusTab {
  return (
    value === "ALL" ||
    value === "DRAFT" ||
    value === "PUBLISHED" ||
    value === "CLOSED"
  );
}

function formatDeadline(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function EmployerJobsPage() {
  const [statusTab, setStatusTab] = useState<JobStatusTab>("ALL");
  const [page, setPage] = useState(1);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  const {
    data: companyRes,
    isLoading: isCompanyLoading,
    isError: isCompanyError,
    error: companyError,
  } = useGetMyCompanyQuery();

  const company = companyRes?.data;
  const { data: subscriptionRes } = useGetMySubscriptionQuery(undefined, {
    skip: !company,
  });
  const subscription = subscriptionRes?.data;

  const companyErrorStatus = (companyError as FetchBaseQueryError | undefined)
    ?.status;
  const isCompanyMissing =
    !isCompanyLoading && (companyErrorStatus === 404 || (!isCompanyError && !company));
  const isCompanyApproved = company?.verifyStatus === "APPROVED";

  const {
    data: jobsRes,
    isLoading: isJobsLoading,
    isFetching: isJobsFetching,
    isError: isJobsError,
    error: jobsError,
    refetch,
  } = useGetMyCompanyJobsQuery(
    {
      page,
      limit: PAGE_LIMIT,
      status: statusTab === "ALL" ? undefined : statusTab,
    },
    {
      skip: isCompanyLoading || isCompanyMissing,
    }
  );

  const [updateJobStatus, { isLoading: isUpdatingStatus }] =
    useUpdateJobStatusMutation();
  const [deleteJob, { isLoading: isDeleting }] = useDeleteJobMutation();

  const isMutating = isUpdatingStatus || isDeleting;
  const jobs = jobsRes?.data ?? [];
  const meta = jobsRes?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? jobs.length;

  const publishDisabledReason = !company
    ? "Create and verify your company first"
    : company.verifyStatus === "PENDING"
      ? "Company approval pending"
      : company.verifyStatus === "REJECTED"
        ? "Company verification rejected"
        : "";

  const handleTabChange = (value: unknown) => {
    if (!isJobStatusTab(value)) return;
    setStatusTab(value);
    setPage(1);
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;

    try {
      if (pendingAction.kind === "PUBLISH") {
        const res = await updateJobStatus({
          id: pendingAction.job._id,
          status: "PUBLISHED",
        }).unwrap();
        toast.success(res.message || "Job published successfully.");
      } else if (pendingAction.kind === "CLOSE") {
        const res = await updateJobStatus({
          id: pendingAction.job._id,
          status: "CLOSED",
        }).unwrap();
        toast.success(res.message || "Job closed successfully.");
      } else {
        const res = await deleteJob(pendingAction.job._id).unwrap();
        toast.success(res.message || "Draft job deleted.");
      }
      setPendingAction(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Action failed. Please try again."));
    }
  };

  if (isCompanyLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-9 w-36" />
        </div>
        <Card>
          <CardContent className="space-y-3 pt-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isCompanyMissing) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Jobs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and manage your company job postings.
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
              You need an employer company workspace before posting jobs. Once
              created and approved by an admin, you can publish jobs publicly.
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Jobs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage draft, published, and closed job openings for{" "}
            {company?.name ?? "your company"}.
          </p>
          {subscription && (
            <p className="mt-1 text-xs text-muted-foreground">
              Plan quota:{" "}
              <span className="font-medium text-foreground">
                {subscription.activePublishedJobs} / {subscription.jobLimit}
              </span>{" "}
              active published jobs ({subscription.plan}){" "}
              <Link
                href="/employer/billing"
                className="font-medium text-primary hover:underline"
              >
                {subscription.remainingSlots === 0
                  ? "Upgrade plan"
                  : "Manage plan"}
              </Link>
            </p>
          )}
        </div>

        <Button nativeButton={false} render={<Link href="/employer/jobs/new" />}>
          <Plus className="size-4" />
          Post New Job
        </Button>
      </div>

      {company?.verifyStatus === "PENDING" && (
        <Alert>
          <Clock className="size-4" />
          <AlertTitle>Company verification pending</AlertTitle>
          <AlertDescription>
            An admin has not approved your company yet. You can create and edit
            draft jobs now, and the Publish button will unlock once your
            company is approved.
          </AlertDescription>
        </Alert>
      )}

      {company?.verifyStatus === "REJECTED" && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Company verification rejected</AlertTitle>
          <AlertDescription className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Publishing is disabled until your company is approved.
              {company.rejectReason
                ? ` Reason: ${company.rejectReason}`
                : ""}
            </span>
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href="/employer/company" />}
            >
              Update Company
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={statusTab} onValueChange={handleTabChange}>
          <TabsList>
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {isJobsFetching && !isJobsLoading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            Refreshing
          </span>
        )}
      </div>

      {isJobsLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isJobsError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load jobs</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(jobsError, "Failed to fetch company jobs.")}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isJobsFetching}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : jobs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Briefcase className="size-6" />
            </div>
            <CardTitle className="text-base">No jobs found</CardTitle>
            <CardDescription className="mt-1 max-w-md">
              {statusTab === "ALL"
                ? "You have not posted any jobs yet. Create your first draft job to get started."
                : `You do not have any ${statusTab.toLowerCase()} jobs right now.`}
            </CardDescription>
            <Button
              className="mt-5"
              nativeButton={false}
              render={<Link href="/employer/jobs/new" />}
            >
              <Plus className="size-4" />
              Create Job
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-base">Job Postings</CardTitle>
              <CardDescription>
                Showing {jobs.length} of {totalCount} jobs
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role</TableHead>
                    <TableHead>Openings &amp; Deadline</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Views</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => {
                    const isHiddenByAdmin = job.moderationStatus === "HIDDEN";
                    const canPublish = job.status !== "PUBLISHED";
                    const canClose = job.status === "PUBLISHED";
                    const canDelete =
                      job.status === "DRAFT" && company?.myRole !== "RECRUITER";
                    const isPublishBlocked =
                      !isCompanyApproved || isHiddenByAdmin;
                    const blockReason = isHiddenByAdmin
                      ? job.moderationReason
                        ? `Hidden by admin: ${job.moderationReason}`
                        : "Hidden by admin moderation"
                      : publishDisabledReason;

                    return (
                      <TableRow key={job._id}>
                        <TableCell className="whitespace-normal">
                          <div className="font-medium text-foreground">
                            {job.title}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {JOB_TYPE_LABELS[job.type] ?? job.type} •{" "}
                            {WORK_MODE_LABELS[job.workMode] ?? job.workMode} •{" "}
                            {job.location}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-foreground">
                            {job.openings}{" "}
                            {job.openings === 1 ? "opening" : "openings"}
                          </div>
                          <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="size-3" />
                            {formatDeadline(job.deadline)}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs whitespace-normal">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={job.status} />
                            {isHiddenByAdmin && <StatusBadge status="HIDDEN" />}
                          </div>
                          {isHiddenByAdmin ? (
                            <p className="mt-1 text-xs text-destructive">
                              {blockReason}
                            </p>
                          ) : (
                            canPublish &&
                            !isCompanyApproved && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {publishDisabledReason}
                              </p>
                            )
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                            <Eye className="size-3.5" />
                            {job.viewCount ?? 0}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              nativeButton={false}
                              render={
                                <Link
                                  href={`/employer/jobs/${job._id}/applicants`}
                                />
                              }
                            >
                              <Users className="size-3.5" />
                              Applicants
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              nativeButton={false}
                              render={
                                <Link href={`/employer/jobs/${job._id}/edit`} />
                              }
                            >
                              <Pencil className="size-3.5" />
                              Edit
                            </Button>

                            {canPublish && (
                              <Button
                                size="sm"
                                variant="default"
                                disabled={isPublishBlocked || isMutating}
                                title={isPublishBlocked ? blockReason : undefined}
                                onClick={() =>
                                  setPendingAction({ kind: "PUBLISH", job })
                                }
                              >
                                <CheckCircle2 className="size-3.5" />
                                Publish
                              </Button>
                            )}

                            {canClose && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isMutating}
                                onClick={() =>
                                  setPendingAction({ kind: "CLOSE", job })
                                }
                              >
                                <XCircle className="size-3.5" />
                                Close
                              </Button>
                            )}

                            {canDelete && (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isMutating}
                                onClick={() =>
                                  setPendingAction({ kind: "DELETE", job })
                                }
                              >
                                <Trash2 className="size-3.5" />
                                Delete
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-3 md:hidden">
            {jobs.map((job) => {
              const isHiddenByAdmin = job.moderationStatus === "HIDDEN";
              const canPublish = job.status !== "PUBLISHED";
              const canClose = job.status === "PUBLISHED";
              const canDelete =
                job.status === "DRAFT" && company?.myRole !== "RECRUITER";
              const isPublishBlocked = !isCompanyApproved || isHiddenByAdmin;
              const blockReason = isHiddenByAdmin
                ? job.moderationReason
                  ? `Hidden by admin: ${job.moderationReason}`
                  : "Hidden by admin moderation"
                : publishDisabledReason;

              return (
                <Card key={job._id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{job.title}</CardTitle>
                        <CardDescription>
                          {JOB_TYPE_LABELS[job.type] ?? job.type} •{" "}
                          {WORK_MODE_LABELS[job.workMode] ?? job.workMode}
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={job.status} />
                        {isHiddenByAdmin && <StatusBadge status="HIDDEN" />}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="text-muted-foreground">{job.location}</div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        {job.openings}{" "}
                        {job.openings === 1 ? "opening" : "openings"} • Due{" "}
                        {formatDeadline(job.deadline)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="size-3.5" />
                        {job.viewCount ?? 0}
                      </span>
                    </div>

                    {isHiddenByAdmin ? (
                      <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
                        {blockReason}
                      </p>
                    ) : (
                      canPublish &&
                      !isCompanyApproved && (
                        <p className="text-xs text-muted-foreground">
                          {publishDisabledReason}
                        </p>
                      )
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link
                            href={`/employer/jobs/${job._id}/applicants`}
                          />
                        }
                      >
                        <Users className="size-3.5" />
                        Applicants
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link href={`/employer/jobs/${job._id}/edit`} />
                        }
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>

                      {canPublish && (
                        <Button
                          size="sm"
                          variant="default"
                          disabled={isPublishBlocked || isMutating}
                          title={isPublishBlocked ? blockReason : undefined}
                          onClick={() =>
                            setPendingAction({ kind: "PUBLISH", job })
                          }
                        >
                          <CheckCircle2 className="size-3.5" />
                          Publish
                        </Button>
                      )}

                      {canClose && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isMutating}
                          onClick={() =>
                            setPendingAction({ kind: "CLOSE", job })
                          }
                        >
                          <XCircle className="size-3.5" />
                          Close
                        </Button>
                      )}

                      {canDelete && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isMutating}
                          onClick={() =>
                            setPendingAction({ kind: "DELETE", job })
                          }
                        >
                          <Trash2 className="size-3.5" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Page {meta?.page ?? page} of {totalPages} ({totalCount} total)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isJobsFetching}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isJobsFetching}
                onClick={() => setPage((prev) => prev + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.kind === "PUBLISH"
                ? "Publish Job"
                : pendingAction?.kind === "CLOSE"
                  ? "Close Job"
                  : "Delete Draft Job"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.kind === "PUBLISH"
                ? `Publish "${pendingAction.job.title}" so candidates can find and apply to it publicly?`
                : pendingAction?.kind === "CLOSE"
                  ? `Close "${pendingAction.job.title}"? Candidates will no longer be able to see or apply to this opening.`
                  : pendingAction
                    ? `Permanently delete draft "${pendingAction.job.title}"? This action cannot be undone.`
                    : "Confirm action."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={
                pendingAction?.kind === "DELETE" ? "destructive" : "default"
              }
              disabled={isMutating}
              onClick={handleConfirmAction}
            >
              {isMutating && <Loader2 className="size-4 animate-spin" />}
              {pendingAction?.kind === "PUBLISH"
                ? "Confirm Publish"
                : pendingAction?.kind === "CLOSE"
                  ? "Confirm Close"
                  : "Confirm Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
