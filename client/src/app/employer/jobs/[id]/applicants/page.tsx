"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Eye,
  FileSearch,
  Kanban,
  Loader2,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { useGetJobApplicationsQuery } from "@/features/applications/applicationApi";
import { EmployerApplicationDialog } from "@/features/applications/components/EmployerApplicationDialog";
import { useGetJobByIdQuery } from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import type {
  ApplicationSortOption,
  ApplicationStage,
  IApplicationCandidateSummary,
} from "@/types/application.types";

type StageFilter = "ALL" | ApplicationStage;

const PAGE_LIMIT = 10;

const SORT_LABELS: Record<ApplicationSortOption, string> = {
  newest: "Newest First",
  matchScore: "Highest Match Score",
};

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

function getCandidateInfo(
  candidateId: string | IApplicationCandidateSummary
): IApplicationCandidateSummary | null {
  return typeof candidateId === "string" ? null : candidateId;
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

export default function EmployerJobApplicantsPage() {
  const params = useParams<{ id: string }>();
  const jobId = typeof params?.id === "string" ? params.id : "";

  const [stageFilter, setStageFilter] = useState<StageFilter>("ALL");
  const [sortBy, setSortBy] = useState<ApplicationSortOption>("newest");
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
      limit: PAGE_LIMIT,
      stage: stageFilter === "ALL" ? undefined : stageFilter,
      sort: sortBy,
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
              You do not have permission to view applicants for another
              company&apos;s job posting.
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

  const handleStageChange = (value: string | null) => {
    if (!isStageFilter(value)) return;
    setStageFilter(value);
    setPage(1);
  };

  const handleSortChange = (value: string | null) => {
    if (value !== "newest" && value !== "matchScore") return;
    setSortBy(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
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
          render={<Link href={`/employer/jobs/${jobId}/pipeline`} />}
        >
          <Kanban className="size-4" />
          Pipeline
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {job ? `${job.title} — Applicants` : "Job Applicants"}
            </h1>
            {job?.status && <StatusBadge status={job.status} />}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Review candidate profiles, open private CVs, add notes, and update
            hiring stages.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select value={sortBy} onValueChange={handleSortChange}>
            <SelectTrigger
              className="w-full sm:w-48"
              aria-label="Sort applicants by"
            >
              <SelectValue>{SORT_LABELS[sortBy]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="matchScore">Highest Match Score</SelectItem>
            </SelectContent>
          </Select>

          <Select value={stageFilter} onValueChange={handleStageChange}>
            <SelectTrigger
              className="w-full sm:w-44"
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
      </div>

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
          <AlertTitle>Unable to load applicants</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Failed to fetch applicants.")}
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
              {stageFilter === "ALL"
                ? "Ekhono kono applicant nei"
                : `No applicants in ${STAGE_LABELS[stageFilter]} stage`}
            </CardTitle>
            <CardDescription className="mt-1 max-w-md">
              {stageFilter === "ALL"
                ? "Candidates apply korle ekhane tader profile, CV, ar stage controls dekha jabe."
                : "Try selecting All Stages to see all applicants for this role."}
            </CardDescription>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">Applicants</CardTitle>
                  <Badge variant="outline">Match score: Suggestion only</Badge>
                </div>
                <CardDescription>
                  Showing {applications.length} of {totalCount} applicants (no
                  candidates hidden by score)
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
                    <TableHead>Candidate</TableHead>
                    <TableHead>Match Score</TableHead>
                    <TableHead>Applied Date</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.map((app) => {
                    const candidate = getCandidateInfo(app.candidateId);
                    const hasScore = typeof app.matchScore === "number";

                    return (
                      <TableRow key={app._id}>
                        <TableCell className="whitespace-normal">
                          <div className="font-medium text-foreground">
                            {candidate?.name ?? "Candidate"}
                          </div>
                          {candidate?.email && (
                            <div className="text-xs text-muted-foreground">
                              {candidate.email}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {hasScore ? (
                            <Badge
                              variant={
                                (app.matchScore ?? 0) >= 70
                                  ? "default"
                                  : "secondary"
                              }
                              className={
                                (app.matchScore ?? 0) >= 70
                                  ? "bg-success text-success-foreground"
                                  : undefined
                              }
                            >
                              <Sparkles className="size-3" />
                              {app.matchScore}% Match
                            </Badge>
                          ) : (
                            <Badge variant="outline">N/A</Badge>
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
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedApplicationId(app._id)}
                          >
                            <Eye className="size-3.5" />
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-3 md:hidden">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-xs text-muted-foreground">
                Showing {applications.length} of {totalCount} applicants
              </span>
              <Badge variant="outline">Suggestion only</Badge>
            </div>
            {applications.map((app) => {
              const candidate = getCandidateInfo(app.candidateId);
              const hasScore = typeof app.matchScore === "number";

              return (
                <Card key={app._id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">
                          {candidate?.name ?? "Candidate"}
                        </CardTitle>
                        {candidate?.email && (
                          <CardDescription>{candidate.email}</CardDescription>
                        )}
                      </div>
                      <StatusBadge status={app.stage} />
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      {hasScore ? (
                        <Badge
                          variant={
                            (app.matchScore ?? 0) >= 70 ? "default" : "secondary"
                          }
                          className={
                            (app.matchScore ?? 0) >= 70
                              ? "bg-success text-success-foreground"
                              : undefined
                          }
                        >
                          <Sparkles className="size-3" />
                          {app.matchScore}% Match
                        </Badge>
                      ) : (
                        <Badge variant="outline">N/A</Badge>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="size-3.5" />
                        {formatAppliedDate(app.createdAt)}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedApplicationId(app._id)}
                    >
                      <Eye className="size-3.5" />
                      Review
                    </Button>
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

      <EmployerApplicationDialog
        applicationId={selectedApplicationId}
        onOpenChange={(open) => {
          if (!open) setSelectedApplicationId(null);
        }}
      />
    </div>
  );
}
