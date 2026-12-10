"use client";

import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Kanban,
  Plus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/shared/StatusBadge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  AnalyticsJobPerformanceItem,
  AnalyticsJobSort,
} from "@/types/analytics.types";
import type { JobListMeta } from "@/types/job.types";

interface JobPerformanceSectionProps {
  jobs: AnalyticsJobPerformanceItem[];
  meta: JobListMeta;
  sort: AnalyticsJobSort;
  isFetching: boolean;
  onSortChange: (sort: AnalyticsJobSort) => void;
  onPageChange: (page: number) => void;
}

const SORT_LABELS: Record<AnalyticsJobSort, string> = {
  applications: "Most Applications",
  views: "Most Views",
  conversion: "Highest Conversion",
};

function formatShortDeadline(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function JobPerformanceSection({
  jobs,
  meta,
  sort,
  isFetching,
  onSortChange,
  onPageChange,
}: JobPerformanceSectionProps) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">Job Performance</CardTitle>
          <CardDescription>
            Views, applications, hires, and conversion rate across your jobs
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Sort by</span>
          <Select
            value={sort}
            onValueChange={(value) => {
              if (
                value === "applications" ||
                value === "views" ||
                value === "conversion"
              ) {
                onSortChange(value);
              }
            }}
          >
            <SelectTrigger className="w-[180px]" aria-label="Sort jobs by">
              <SelectValue>{SORT_LABELS[sort]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="applications">Most Applications</SelectItem>
              <SelectItem value="views">Most Views</SelectItem>
              <SelectItem value="conversion">Highest Conversion</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 px-4 py-12 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Briefcase className="size-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No jobs posted yet
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Post a job opening to start tracking views, conversion rates, and
              hiring progress.
            </p>
            <Button
              className="mt-4"
              size="sm"
              nativeButton={false}
              render={<Link href="/employer/jobs/new" />}
            >
              <Plus className="size-4" />
              Post First Job
            </Button>
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Views</TableHead>
                    <TableHead className="text-right">Applications</TableHead>
                    <TableHead className="text-right">Hired</TableHead>
                    <TableHead className="text-right">Conversion</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => (
                    <TableRow key={job._id}>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          <Link
                            href={`/employer/jobs/${job._id}/applicants`}
                            className="hover:underline"
                          >
                            {job.title}
                          </Link>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Deadline {formatShortDeadline(job.deadline)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={job.status} />
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {job.viewCount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {job.applications.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {job.hired.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {job.conversionRate}%
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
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
                            variant="ghost"
                            nativeButton={false}
                            render={
                              <Link
                                href={`/employer/jobs/${job._id}/pipeline`}
                              />
                            }
                          >
                            <Kanban className="size-3.5" />
                            Pipeline
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="space-y-3 md:hidden">
              {jobs.map((job) => (
                <Card key={job._id} className="min-w-0">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/employer/jobs/${job._id}/applicants`}
                          className="block truncate text-sm font-semibold text-foreground hover:underline"
                        >
                          {job.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Deadline {formatShortDeadline(job.deadline)}
                        </p>
                      </div>
                      <StatusBadge status={job.status} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2.5 text-xs">
                      <div>
                        <span className="text-muted-foreground">Views</span>
                        <p className="font-semibold text-foreground">
                          {job.viewCount.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          Applications
                        </span>
                        <p className="font-semibold text-foreground">
                          {job.applications.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Hired</span>
                        <p className="font-semibold text-foreground">
                          {job.hired.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          Conversion
                        </span>
                        <p className="font-semibold text-foreground">
                          {job.conversionRate}%
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link href={`/employer/jobs/${job._id}/applicants`} />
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
                          <Link href={`/employer/jobs/${job._id}/pipeline`} />
                        }
                      >
                        <Kanban className="size-3.5" />
                        Pipeline
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {meta.totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row">
                <p className="text-xs text-muted-foreground">
                  Showing page {meta.page} of {meta.totalPages} ({meta.total}{" "}
                  {meta.total === 1 ? "job" : "jobs"})
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={meta.page <= 1 || isFetching}
                    onClick={() => onPageChange(meta.page - 1)}
                  >
                    <ChevronLeft className="size-4" />
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={meta.page >= meta.totalPages || isFetching}
                    onClick={() => onPageChange(meta.page + 1)}
                  >
                    Next
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
