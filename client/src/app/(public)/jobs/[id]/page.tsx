"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  MapPin,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState } from "react";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ApplyJobDialog } from "@/features/applications/components/ApplyJobDialog";
import { JobMatchCard } from "@/features/jobs/components/JobMatchCard";
import { SaveJobButton } from "@/features/jobs/components/SaveJobButton";
import {
  formatJobDate,
  formatJobSalary,
  getJobCompanyInfo,
  JOB_TYPE_LABELS,
  WORK_MODE_LABELS,
} from "@/features/jobs/job.utils";
import { useGetJobByIdQuery } from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { useAppSelector } from "@/store/hooks";

export default function PublicJobDetailsPage() {
  const params = useParams<{ id: string }>();
  const jobId = typeof params?.id === "string" ? params.id : "";

  const { user, isAuthenticated, isAuthInitialized } = useAppSelector(
    (state) => state.auth
  );

  const [nowMs, setNowMs] = useState<number | null>(null);
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [appliedInSession, setAppliedInSession] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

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

  const errorStatus = (error as FetchBaseQueryError | undefined)?.status;

  if (!isLoading && (errorStatus === 404 || errorStatus === 400)) {
    notFound();
  }

  const job = jobRes?.data;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-36" />
        <Card>
          <CardHeader className="space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/3" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/jobs" />}
        >
          <ArrowLeft className="size-4" />
          Back to Jobs
        </Button>

        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load job details</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Failed to fetch job details.")}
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
      </div>
    );
  }

  const company = getJobCompanyInfo(job.companyId);
  const deadlineMs = new Date(job.deadline).getTime();
  const isDeadlinePassed =
    nowMs !== null && !Number.isNaN(deadlineMs) && deadlineMs <= nowMs;
  const isApplicationsClosed = job.status === "CLOSED" || isDeadlinePassed;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/jobs" />}
        >
          <ArrowLeft className="size-4" />
          Back to Jobs
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">
                  {JOB_TYPE_LABELS[job.type] ?? job.type}
                </Badge>
                <Badge variant="outline">
                  {WORK_MODE_LABELS[job.workMode] ?? job.workMode}
                </Badge>
                {isApplicationsClosed && (
                  <Badge variant="destructive">Applications closed</Badge>
                )}
              </div>

              <CardTitle className="text-2xl sm:text-3xl">
                {job.title}
              </CardTitle>

              <CardDescription className="flex flex-wrap items-center gap-2 text-base">
                <Building2 className="size-4 shrink-0" />
                {company?.slug ? (
                  <Link
                    href={`/companies/${company.slug}`}
                    className="font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {company.name}
                  </Link>
                ) : (
                  <span>{company?.name ?? "Verified Company"}</span>
                )}
                {company?.industry && (
                  <span className="text-sm text-muted-foreground">
                    • {company.industry}
                  </span>
                )}
              </CardDescription>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <SaveJobButton
                jobId={job._id}
                isSaved={job.isSaved}
                showLabel
                variant="outline"
                size="lg"
              />

              {isApplicationsClosed ? (
                <Button size="lg" variant="secondary" disabled>
                  Applications closed
                </Button>
              ) : !isAuthInitialized ? (
                <Skeleton className="h-9 w-36" />
              ) : !isAuthenticated || !user ? (
                <Button
                  size="lg"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/login?redirect=${encodeURIComponent(`/jobs/${job._id}`)}`}
                    />
                  }
                >
                  Sign in to Apply
                </Button>
              ) : user.role === "CANDIDATE" ? (
                job.hasApplied || appliedInSession ? (
                  job.applicationStage === "WITHDRAWN" ? (
                    <Button size="lg" variant="secondary" disabled>
                      Withdrawn
                    </Button>
                  ) : (
                    <Button size="lg" variant="secondary" disabled>
                      <CheckCircle2 className="size-4" />
                      Applied
                    </Button>
                  )
                ) : (
                  <Button
                    size="lg"
                    onClick={() => setApplyDialogOpen(true)}
                  >
                    Apply Now
                  </Button>
                )
              ) : (
                <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  Only candidate accounts can apply to jobs.
                </p>
              )}
            </div>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="space-y-6 pt-6">
          {isApplicationsClosed && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Applications closed</AlertTitle>
              <AlertDescription>
                {job.status === "CLOSED"
                  ? "This job posting has been closed by the employer."
                  : "The application deadline for this role has already passed."}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="size-3.5" />
                Location
              </div>
              <div className="text-sm font-medium text-foreground">
                {job.location}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Wallet className="size-3.5" />
                Salary
              </div>
              <div className="text-sm font-medium text-foreground">
                {formatJobSalary(job.salary)}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Briefcase className="size-3.5" />
                Experience
              </div>
              <div className="text-sm font-medium text-foreground">
                {job.experienceLevel}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="size-3.5" />
                Openings
              </div>
              <div className="text-sm font-medium text-foreground">
                {job.openings} {job.openings === 1 ? "position" : "positions"}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="size-3.5" />
                Deadline
              </div>
              <div className="text-sm font-medium text-foreground">
                {formatJobDate(job.deadline)}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Eye className="size-3.5" />
                Views
              </div>
              <div className="text-sm font-medium text-foreground">
                {job.viewCount ?? 0}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              Required Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {job.skills.map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>

          {isAuthInitialized &&
            isAuthenticated &&
            user?.role === "CANDIDATE" && <JobMatchCard jobId={job._id} />}

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              Job Description
            </h2>
            <div className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
              {job.description}
            </div>
          </div>

          {company && (
            <>
              <Separator />
              <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-muted-foreground">
                    About the Company
                  </div>
                  <div className="font-semibold text-foreground">
                    {company.name}
                  </div>
                  {(company.industry || company.location) && (
                    <div className="text-xs text-muted-foreground">
                      {[company.industry, company.location]
                        .filter(Boolean)
                        .join(" • ")}
                    </div>
                  )}
                </div>

                {company.slug && (
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<Link href={`/companies/${company.slug}`} />}
                  >
                    View Company Profile
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ApplyJobDialog
        open={applyDialogOpen}
        onOpenChange={setApplyDialogOpen}
        jobId={job._id}
        jobTitle={job.title}
        companyName={company?.name}
        onApplied={() => setAppliedInSession(true)}
      />
    </div>
  );
}
