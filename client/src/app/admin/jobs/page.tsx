"use client";

import {
  AlertCircle,
  Briefcase,
  Calendar,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useGetAdminJobsQuery,
  useModerateJobMutation,
} from "@/features/admin/adminApi";
import { AdminJobPreviewDialog } from "@/features/admin/components/AdminJobPreviewDialog";
import { ModerateJobDialog } from "@/features/admin/components/ModerateJobDialog";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { AdminJobItem } from "@/types/admin.types";
import type { JobModerationStatus, JobStatus } from "@/types/job.types";

type ModerationTab = "ALL" | JobModerationStatus;
type JobStatusFilter = "ALL" | JobStatus;

const PAGE_LIMIT = 10;

const MODERATION_TABS: Array<{ value: ModerationTab; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "HIDDEN", label: "Hidden" },
];

const JOB_STATUS_LABELS: Record<JobStatusFilter, string> = {
  ALL: "All Job Statuses",
  PUBLISHED: "Published",
  DRAFT: "Draft",
  CLOSED: "Closed",
};

function isModerationTab(value: unknown): value is ModerationTab {
  return value === "ALL" || value === "ACTIVE" || value === "HIDDEN";
}

function isJobStatusFilter(value: unknown): value is JobStatusFilter {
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
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getCompanyDisplay(companyId: AdminJobItem["companyId"]) {
  if (typeof companyId === "string") {
    return { name: companyId, verifyStatus: undefined };
  }
  return {
    name: companyId.name || "Unknown company",
    verifyStatus: companyId.verifyStatus,
  };
}

export default function AdminJobsPage() {
  const [moderationTab, setModerationTab] = useState<ModerationTab>("ALL");
  const [jobStatusFilter, setJobStatusFilter] =
    useState<JobStatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [previewTarget, setPreviewTarget] = useState<AdminJobItem | null>(null);
  const [hideTarget, setHideTarget] = useState<AdminJobItem | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<AdminJobItem | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== normalized) {
          setPage(1);
        }
        return normalized;
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAdminJobsQuery({
    page,
    limit: PAGE_LIMIT,
    moderationStatus: moderationTab === "ALL" ? undefined : moderationTab,
    status: jobStatusFilter === "ALL" ? undefined : jobStatusFilter,
    search: debouncedSearch || undefined,
  });

  const [moderateJob, { isLoading: isModerating }] = useModerateJobMutation();

  const jobs = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? jobs.length;

  const hasActiveFilters =
    moderationTab !== "ALL" ||
    jobStatusFilter !== "ALL" ||
    debouncedSearch.length > 0;

  const handleModerationTabChange = (value: unknown) => {
    if (!isModerationTab(value)) return;
    setModerationTab(value);
    setPage(1);
  };

  const handleJobStatusChange = (value: unknown) => {
    if (!isJobStatusFilter(value)) return;
    setJobStatusFilter(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setModerationTab("ALL");
    setJobStatusFilter("ALL");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  const handleConfirmHide = async (jobId: string, moderationReason: string) => {
    try {
      const res = await moderateJob({
        id: jobId,
        moderationStatus: "HIDDEN",
        moderationReason,
      }).unwrap();
      toast.success(res.message || "Job hidden from public listings");
      setHideTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to hide job"));
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    try {
      const res = await moderateJob({
        id: restoreTarget._id,
        moderationStatus: "ACTIVE",
      }).unwrap();
      toast.success(res.message || `"${restoreTarget.title}" restored`);
      setRestoreTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to restore job"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Jobs Moderation
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review job postings across companies and hide or restore listings
            that violate platform guidelines.
          </p>
        </div>

        <Tabs value={moderationTab} onValueChange={handleModerationTabChange}>
          <TabsList>
            {MODERATION_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by job title, company, location, or skill..."
              className="pl-9"
            />
          </div>

          <Select
            value={jobStatusFilter}
            onValueChange={handleJobStatusChange}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by job status" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(JOB_STATUS_LABELS) as JobStatusFilter[]).map(
                (key) => (
                  <SelectItem key={key} value={key}>
                    {JOB_STATUS_LABELS[key]}
                  </SelectItem>
                )
              )}
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleResetFilters}>
              Reset
            </Button>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load jobs</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{getApiErrorMessage(error, "Failed to fetch job list.")}</span>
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
      ) : jobs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Briefcase className="size-6" />
            </div>
            <CardTitle className="text-base">No jobs found</CardTitle>
            <CardDescription className="mt-1 max-w-md">
              {hasActiveFilters
                ? "No job postings match your current filters."
                : "No jobs have been created on the platform yet."}
            </CardDescription>
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={handleResetFilters}
              >
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <CardTitle className="text-base">Platform Jobs</CardTitle>
                <CardDescription>
                  Showing {jobs.length} of {totalCount} jobs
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
                    <TableHead>Job &amp; Location</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Job Status</TableHead>
                    <TableHead>Moderation</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => {
                    const company = getCompanyDisplay(job.companyId);
                    const isHidden = job.moderationStatus === "HIDDEN";

                    return (
                      <TableRow key={job._id}>
                        <TableCell className="max-w-xs whitespace-normal">
                          <div className="font-medium text-foreground">
                            {job.title}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {job.location} • {job.workMode}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="text-sm font-medium text-foreground">
                            {company.name}
                          </div>
                          {company.verifyStatus && (
                            <div className="mt-1">
                              <StatusBadge status={company.verifyStatus} />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={job.status} />
                        </TableCell>
                        <TableCell className="max-w-xs whitespace-normal">
                          <StatusBadge status={job.moderationStatus} />
                          {isHidden && job.moderationReason && (
                            <p className="mt-1 text-xs text-destructive">
                              {job.moderationReason}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="size-3" />
                            {formatDeadline(job.deadline)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPreviewTarget(job)}
                            >
                              <Eye className="size-3.5" />
                              View
                            </Button>
                            {isHidden ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isModerating}
                                onClick={() => setRestoreTarget(job)}
                              >
                                <RotateCcw className="size-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isModerating}
                                onClick={() => setHideTarget(job)}
                              >
                                <EyeOff className="size-3.5" />
                                Hide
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
              const company = getCompanyDisplay(job.companyId);
              const isHidden = job.moderationStatus === "HIDDEN";

              return (
                <Card key={job._id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{job.title}</CardTitle>
                        <CardDescription>
                          {company.name} • {job.location}
                        </CardDescription>
                      </div>
                      <StatusBadge status={job.moderationStatus} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={job.status} />
                      {company.verifyStatus && (
                        <StatusBadge status={company.verifyStatus} />
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="size-3" />
                        {formatDeadline(job.deadline)}
                      </span>
                    </div>

                    {isHidden && job.moderationReason && (
                      <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
                        Reason: {job.moderationReason}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPreviewTarget(job)}
                      >
                        <Eye className="size-3.5" />
                        View
                      </Button>
                      {isHidden ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isModerating}
                          onClick={() => setRestoreTarget(job)}
                        >
                          <RotateCcw className="size-3.5" />
                          Restore
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isModerating}
                          onClick={() => setHideTarget(job)}
                        >
                          <EyeOff className="size-3.5" />
                          Hide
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

      <AdminJobPreviewDialog
        job={previewTarget}
        onOpenChange={(open) => {
          if (!open) setPreviewTarget(null);
        }}
      />

      <ModerateJobDialog
        job={hideTarget}
        isSubmitting={isModerating}
        onOpenChange={(open) => {
          if (!open) setHideTarget(null);
        }}
        onConfirm={handleConfirmHide}
      />

      <AlertDialog
        open={Boolean(restoreTarget)}
        onOpenChange={(open) => {
          if (!open) setRestoreTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore Job Posting</AlertDialogTitle>
            <AlertDialogDescription>
              {restoreTarget
                ? `Are you sure you want to restore "${restoreTarget.title}" to ACTIVE status? If its job status is PUBLISHED and deadline is in the future, it will reappear in public listings.`
                : "Restore this job posting?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isModerating}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isModerating}
              onClick={handleConfirmRestore}
            >
              {isModerating && <Loader2 className="size-4 animate-spin" />}
              Confirm Restore
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
