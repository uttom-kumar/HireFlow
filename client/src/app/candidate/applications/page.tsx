"use client";

import {
  AlertCircle,
  Briefcase,
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  MapPin,
  Undo2,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useGetMyApplicationsQuery,
  useWithdrawApplicationMutation,
} from "@/features/applications/applicationApi";
import { ApplicationDetailsDialog } from "@/features/applications/components/ApplicationDetailsDialog";
import { useGetMyInterviewsQuery } from "@/features/interviews/interviewApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { getSafeHttpUrl } from "@/lib/utils";
import type {
  ApplicationStage,
  IApplication,
  IApplicationCompanySummary,
  IApplicationJobSummary,
} from "@/types/application.types";

type StageFilter = "ALL" | ApplicationStage;

const PAGE_LIMIT = 10;

const STAGE_LABELS: Record<StageFilter, string> = {
  ALL: "All Stages",
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

const TERMINAL_STAGES: ApplicationStage[] = [
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];

function isStageFilter(value: unknown): value is StageFilter {
  return (
    value === "ALL" ||
    value === "APPLIED" ||
    value === "SCREENING" ||
    value === "INTERVIEW" ||
    value === "OFFER" ||
    value === "HIRED" ||
    value === "REJECTED" ||
    value === "WITHDRAWN"
  );
}

function getJobInfo(
  jobId: string | IApplicationJobSummary
): IApplicationJobSummary | null {
  return typeof jobId === "string" ? null : jobId;
}

function getCompanyInfo(
  companyId: string | IApplicationCompanySummary
): IApplicationCompanySummary | null {
  return typeof companyId === "string" ? null : companyId;
}

function formatAppliedDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatInterviewDateTime(iso?: string): string {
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

export default function CandidateApplicationsPage() {
  const [stageFilter, setStageFilter] = useState<StageFilter>("ALL");
  const [page, setPage] = useState(1);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<IApplication | null>(
    null
  );

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetMyApplicationsQuery({
    page,
    limit: PAGE_LIMIT,
    stage: stageFilter === "ALL" ? undefined : stageFilter,
  });

  const { data: upcomingInterviewsRes, isLoading: isInterviewsLoading } =
    useGetMyInterviewsQuery({ upcoming: true });
  const upcomingInterviews = upcomingInterviewsRes?.data ?? [];

  const [withdrawApplication, { isLoading: isWithdrawing }] =
    useWithdrawApplicationMutation();

  const applications = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? applications.length;

  const handleStageChange = (value: string | null) => {
    if (!isStageFilter(value)) return;
    setStageFilter(value);
    setPage(1);
  };

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return;
    try {
      const res = await withdrawApplication(withdrawTarget._id).unwrap();
      toast.success(res.message || "Application withdrawn.");
      setWithdrawTarget(null);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to withdraw application.")
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your submitted job applications and hiring pipeline progress.
          </p>
        </div>

        <Select value={stageFilter} onValueChange={handleStageChange}>
          <SelectTrigger
            className="w-full sm:w-48"
            aria-label="Filter by stage"
          >
            <SelectValue>{STAGE_LABELS[stageFilter]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(STAGE_LABELS).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isInterviewsLoading ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : upcomingInterviews.length > 0 ? (
        <Card className="border-primary/25 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="size-4 text-primary" />
              <span>Upcoming Interviews ({upcomingInterviews.length})</span>
            </CardTitle>
            <CardDescription>
              Scheduled interviews for your active applications.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {upcomingInterviews.map((interview) => {
              const appSummary =
                typeof interview.applicationId === "string"
                  ? null
                  : interview.applicationId;
              const jobSummary =
                appSummary && typeof appSummary.jobId !== "string"
                  ? appSummary.jobId
                  : null;
              const companySummary =
                appSummary && typeof appSummary.companyId !== "string"
                  ? appSummary.companyId
                  : null;
              const safeMeetingUrl = getSafeHttpUrl(interview.link);

              return (
                <div
                  key={interview._id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-card p-3.5 text-sm"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {jobSummary?.title ?? "Interview"}
                      </span>
                      <Badge variant="outline">
                        {interview.mode === "ONLINE" ? (
                          <Video className="mr-1 size-3" />
                        ) : (
                          <MapPin className="mr-1 size-3" />
                        )}
                        {interview.mode}
                      </Badge>
                    </div>
                    {companySummary?.name && (
                      <p className="text-xs text-muted-foreground">
                        {companySummary.name}
                      </p>
                    )}
                    <p className="text-xs font-medium text-foreground">
                      {formatInterviewDateTime(interview.scheduledAt)}
                    </p>
                    {interview.mode === "ONSITE" && interview.location && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" />
                        <span>{interview.location}</span>
                      </p>
                    )}
                    {interview.note && (
                      <p className="text-xs text-muted-foreground">
                        {interview.note}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {interview.mode === "ONLINE" && safeMeetingUrl && (
                      <Button
                        size="xs"
                        nativeButton={false}
                        render={
                          <a
                            href={safeMeetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          />
                        }
                      >
                        <span>Join Meeting</span>
                        <ExternalLink className="size-3" />
                      </Button>
                    )}
                    {appSummary?._id && (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => setDetailsId(appSummary._id)}
                      >
                        View Application
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      {isLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load applications</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Failed to fetch your applications.")}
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
              <FileText className="size-6" />
            </div>
            <CardTitle className="text-base">
              {stageFilter === "ALL"
                ? "Ekhono kono job e apply korenni"
                : `No applications in ${STAGE_LABELS[stageFilter]} stage`}
            </CardTitle>
            <CardDescription className="mt-1 max-w-md">
              {stageFilter === "ALL"
                ? "Open roles dekhe ekhon-i apply shuru korun ar ekhan theke stage track korun."
                : "Try switching the stage filter to view your other applications."}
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
          <Card className="hidden md:block">
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <CardTitle className="text-base">Submitted Applications</CardTitle>
                <CardDescription>
                  Showing {applications.length} of {totalCount} applications
                </CardDescription>
              </div>
              {isFetching && (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Refreshing
                </span>
              )}
            </CardHeader>
            <CardContent className="pt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Applied Date</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.map((app) => {
                    const job = getJobInfo(app.jobId);
                    const company = getCompanyInfo(app.companyId);
                    const canWithdraw = !TERMINAL_STAGES.includes(app.stage);

                    return (
                      <TableRow key={app._id}>
                        <TableCell className="whitespace-normal">
                          {job ? (
                            <Link
                              href={`/jobs/${job._id}`}
                              className="font-medium text-foreground hover:text-primary hover:underline"
                            >
                              {job.title}
                            </Link>
                          ) : (
                            <span className="font-medium text-foreground">
                              Job Opening
                            </span>
                          )}
                          {job?.location && (
                            <div className="text-xs text-muted-foreground">
                              {job.location}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {company ? (
                            <Link
                              href={`/companies/${company.slug}`}
                              className="text-sm text-foreground hover:text-primary hover:underline"
                            >
                              {company.name}
                            </Link>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="size-3.5" />
                            {formatAppliedDate(app.createdAt)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={app.stage} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDetailsId(app._id)}
                            >
                              <Eye className="size-3.5" />
                              Timeline
                            </Button>

                            {canWithdraw && (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isWithdrawing}
                                onClick={() => setWithdrawTarget(app)}
                              >
                                <Undo2 className="size-3.5" />
                                Withdraw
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
            {applications.map((app) => {
              const job = getJobInfo(app.jobId);
              const company = getCompanyInfo(app.companyId);
              const canWithdraw = !TERMINAL_STAGES.includes(app.stage);

              return (
                <Card key={app._id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">
                          {job ? (
                            <Link
                              href={`/jobs/${job._id}`}
                              className="hover:text-primary hover:underline"
                            >
                              {job.title}
                            </Link>
                          ) : (
                            "Job Opening"
                          )}
                        </CardTitle>
                        <CardDescription>
                          {company ? (
                            <Link
                              href={`/companies/${company.slug}`}
                              className="hover:underline"
                            >
                              {company.name}
                            </Link>
                          ) : (
                            "Company"
                          )}
                        </CardDescription>
                      </div>
                      <StatusBadge status={app.stage} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="size-3.5" />
                      Applied {formatAppliedDate(app.createdAt)}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDetailsId(app._id)}
                      >
                        <Eye className="size-3.5" />
                        View Timeline
                      </Button>

                      {canWithdraw && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isWithdrawing}
                          onClick={() => setWithdrawTarget(app)}
                        >
                          <Undo2 className="size-3.5" />
                          Withdraw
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

      <ApplicationDetailsDialog
        applicationId={detailsId}
        onOpenChange={(open) => {
          if (!open) setDetailsId(null);
        }}
      />

      <AlertDialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(open) => {
          if (!open) setWithdrawTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw Application</AlertDialogTitle>
            <AlertDialogDescription>
              {withdrawTarget
                ? `Are you sure you want to withdraw your application for "${getJobInfo(withdrawTarget.jobId)?.title ?? "this job"}"? You cannot re-apply to the same job after withdrawing.`
                : "Confirm withdrawal."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isWithdrawing}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isWithdrawing}
              onClick={handleConfirmWithdraw}
            >
              {isWithdrawing && <Loader2 className="size-4 animate-spin" />}
              Confirm Withdraw
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
