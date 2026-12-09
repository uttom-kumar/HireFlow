"use client";

import {
  AlertCircle,
  Briefcase,
  Loader2,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { JobCard } from "@/features/jobs/components/JobCard";
import {
  JobFilters,
  type JobFilterState,
} from "@/features/jobs/components/JobFilters";
import { useGetPublicJobsQuery } from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { JobType, PublicJobSort, WorkMode } from "@/types/job.types";

const PAGE_LIMIT = 10;

const SORT_LABELS: Record<PublicJobSort, string> = {
  newest: "Newest First",
  salary: "Highest Salary",
};

function parseJobType(raw: string | null): "ALL" | JobType {
  if (
    raw === "FULL_TIME" ||
    raw === "PART_TIME" ||
    raw === "CONTRACT" ||
    raw === "INTERNSHIP"
  ) {
    return raw;
  }
  return "ALL";
}

function parseWorkMode(raw: string | null): "ALL" | WorkMode {
  if (raw === "ONSITE" || raw === "REMOTE" || raw === "HYBRID") {
    return raw;
  }
  return "ALL";
}

function parseSort(raw: string | null): PublicJobSort {
  return raw === "salary" ? "salary" : "newest";
}

function parsePage(raw: string | null): number {
  const num = Number(raw);
  return Number.isFinite(num) && num >= 1 ? Math.floor(num) : 1;
}

function JobsPageSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <Card key={index}>
          <CardContent className="space-y-3 pt-6">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-6 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function JobsDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const urlSearch = searchParams.get("search") ?? "";
  const urlType = parseJobType(searchParams.get("type"));
  const urlWorkMode = parseWorkMode(searchParams.get("workMode"));
  const urlLocation = searchParams.get("location") ?? "";
  const urlSkills = searchParams.get("skills") ?? "";
  const urlSalaryMin = searchParams.get("salaryMin") ?? "";
  const urlSort = parseSort(searchParams.get("sort"));
  const urlPage = parsePage(searchParams.get("page"));

  const [draftInputs, setDraftInputs] = useState({
    search: urlSearch,
    location: urlLocation,
    skills: urlSkills,
    salaryMin: urlSalaryMin,
  });

  const lastUrlQueryRef = useRef(searchParams.toString());

  useEffect(() => {
    const currentUrlQuery = searchParams.toString();
    if (currentUrlQuery !== lastUrlQueryRef.current) {
      lastUrlQueryRef.current = currentUrlQuery;
      const syncTimer = setTimeout(() => {
        setDraftInputs({
          search: urlSearch,
          location: urlLocation,
          skills: urlSkills,
          salaryMin: urlSalaryMin,
        });
      }, 0);
      return () => clearTimeout(syncTimer);
    }
  }, [searchParams, urlSearch, urlLocation, urlSkills, urlSalaryMin]);

  const pushQueryParams = (updates: {
    search?: string;
    type?: "ALL" | JobType;
    workMode?: "ALL" | WorkMode;
    location?: string;
    skills?: string;
    salaryMin?: string;
    sort?: PublicJobSort;
    page?: number;
  }) => {
    const params = new URLSearchParams();

    const nextSearch = (updates.search ?? urlSearch).trim();
    const nextType = updates.type ?? urlType;
    const nextWorkMode = updates.workMode ?? urlWorkMode;
    const nextLocation = (updates.location ?? urlLocation).trim();
    const nextSkills = (updates.skills ?? urlSkills).trim();
    const nextSalaryMin = (updates.salaryMin ?? urlSalaryMin).trim();
    const nextSort = updates.sort ?? urlSort;
    const nextPage = updates.page ?? urlPage;

    if (nextSearch) params.set("search", nextSearch);
    if (nextType !== "ALL") params.set("type", nextType);
    if (nextWorkMode !== "ALL") params.set("workMode", nextWorkMode);
    if (nextLocation) params.set("location", nextLocation);
    if (nextSkills) params.set("skills", nextSkills);
    if (nextSalaryMin) params.set("salaryMin", nextSalaryMin);
    if (nextSort !== "newest") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));

    const queryString = params.toString();
    lastUrlQueryRef.current = queryString;
    router.push(queryString ? `/jobs?${queryString}` : "/jobs", {
      scroll: false,
    });
  };

  useEffect(() => {
    const hasDraftDiff =
      draftInputs.search.trim() !== urlSearch.trim() ||
      draftInputs.location.trim() !== urlLocation.trim() ||
      draftInputs.skills.trim() !== urlSkills.trim() ||
      draftInputs.salaryMin.trim() !== urlSalaryMin.trim();

    if (!hasDraftDiff) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      const nextSearch = draftInputs.search.trim();
      const nextLocation = draftInputs.location.trim();
      const nextSkills = draftInputs.skills.trim();
      const nextSalaryMin = draftInputs.salaryMin.trim();

      if (nextSearch) params.set("search", nextSearch);
      if (urlType !== "ALL") params.set("type", urlType);
      if (urlWorkMode !== "ALL") params.set("workMode", urlWorkMode);
      if (nextLocation) params.set("location", nextLocation);
      if (nextSkills) params.set("skills", nextSkills);
      if (nextSalaryMin) params.set("salaryMin", nextSalaryMin);
      if (urlSort !== "newest") params.set("sort", urlSort);

      const queryString = params.toString();
      lastUrlQueryRef.current = queryString;
      router.push(queryString ? `/jobs?${queryString}` : "/jobs", {
        scroll: false,
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [
    draftInputs,
    router,
    urlLocation,
    urlSalaryMin,
    urlSearch,
    urlSkills,
    urlSort,
    urlType,
    urlWorkMode,
  ]);

  const parsedSalaryMin =
    urlSalaryMin.trim() && Number.isFinite(Number(urlSalaryMin))
      ? Number(urlSalaryMin)
      : undefined;

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetPublicJobsQuery({
    page: urlPage,
    limit: PAGE_LIMIT,
    search: urlSearch || undefined,
    type: urlType === "ALL" ? undefined : urlType,
    workMode: urlWorkMode === "ALL" ? undefined : urlWorkMode,
    location: urlLocation || undefined,
    skills: urlSkills || undefined,
    salaryMin: parsedSalaryMin,
    sort: urlSort,
  });

  const jobs = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? jobs.length;

  const filterState: JobFilterState = {
    type: urlType,
    workMode: urlWorkMode,
    location: draftInputs.location,
    skills: draftInputs.skills,
    salaryMin: draftInputs.salaryMin,
  };

  const hasActiveFilters = Boolean(
    draftInputs.search.trim() ||
      urlType !== "ALL" ||
      urlWorkMode !== "ALL" ||
      draftInputs.location.trim() ||
      draftInputs.skills.trim() ||
      draftInputs.salaryMin.trim()
  );

  const handleFilterChange = (patch: Partial<JobFilterState>) => {
    if (
      patch.location !== undefined ||
      patch.skills !== undefined ||
      patch.salaryMin !== undefined
    ) {
      setDraftInputs((prev) => ({
        ...prev,
        ...(patch.location !== undefined ? { location: patch.location } : {}),
        ...(patch.skills !== undefined ? { skills: patch.skills } : {}),
        ...(patch.salaryMin !== undefined ? { salaryMin: patch.salaryMin } : {}),
      }));
    }

    if (patch.type !== undefined || patch.workMode !== undefined) {
      pushQueryParams({
        ...(patch.type !== undefined ? { type: patch.type } : {}),
        ...(patch.workMode !== undefined ? { workMode: patch.workMode } : {}),
        page: 1,
      });
    }
  };

  const handleResetFilters = () => {
    setDraftInputs({
      search: "",
      location: "",
      skills: "",
      salaryMin: "",
    });
    lastUrlQueryRef.current = "";
    router.push("/jobs", { scroll: false });
    setMobileFilterOpen(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Browse Open Jobs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Discover active roles from verified companies across Bangladesh and
            remote teams.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={draftInputs.search}
              onChange={(e) =>
                setDraftInputs((prev) => ({ ...prev, search: e.target.value }))
              }
              placeholder="Search jobs by title, skills, or location..."
              className="pl-9"
              aria-label="Search jobs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={urlSort}
              onValueChange={(value) => {
                if (value === "newest" || value === "salary") {
                  pushQueryParams({ sort: value, page: 1 });
                }
              }}
            >
              <SelectTrigger className="w-full sm:w-44" aria-label="Sort jobs">
                <SelectValue>{SORT_LABELS[urlSort]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="salary">Highest Salary</SelectItem>
              </SelectContent>
            </Select>

            <div className="lg:hidden">
              <Sheet
                open={mobileFilterOpen}
                onOpenChange={setMobileFilterOpen}
              >
                <SheetTrigger
                  render={
                    <Button variant="outline" className="shrink-0" />
                  }
                >
                  <SlidersHorizontal className="size-4" />
                  <span>Filters</span>
                </SheetTrigger>
                <SheetContent side="left" className="overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>Filter Jobs</SheetTitle>
                    <SheetDescription>
                      Narrow results by job type, work mode, skills, and
                      salary.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="px-4 pb-6">
                    <JobFilters
                      filters={filterState}
                      hasActiveFilters={hasActiveFilters}
                      onChange={handleFilterChange}
                      onReset={handleResetFilters}
                    />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <aside className="hidden w-72 shrink-0 lg:block">
            <Card>
              <CardContent className="pt-6">
                <JobFilters
                  filters={filterState}
                  hasActiveFilters={hasActiveFilters}
                  onChange={handleFilterChange}
                  onReset={handleResetFilters}
                />
              </CardContent>
            </Card>
          </aside>

          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>
                {isLoading
                  ? "Loading jobs..."
                  : `${totalCount} open ${totalCount === 1 ? "job" : "jobs"} found`}
              </span>
              {isFetching && !isLoading && (
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <Loader2 className="size-3.5 animate-spin" />
                  Updating
                </span>
              )}
            </div>

            {isLoading ? (
              <JobsPageSkeleton />
            ) : isError ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Unable to load jobs</AlertTitle>
                <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    {getApiErrorMessage(error, "Failed to fetch open jobs.")}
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
            ) : jobs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Briefcase className="size-6" />
                  </div>
                  <CardTitle className="text-base">
                    No matching jobs found
                  </CardTitle>
                  <CardDescription className="mt-1 max-w-md">
                    {hasActiveFilters
                      ? "Try adjusting or clearing your search keywords and filters."
                      : "There are no active job openings right now. Check back soon."}
                  </CardDescription>
                  {hasActiveFilters && (
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={handleResetFilters}
                    >
                      Clear All Filters
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="grid gap-4">
                  {jobs.map((job) => (
                    <JobCard key={job._id} job={job} />
                  ))}
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Page {meta?.page ?? urlPage} of {totalPages} ({totalCount}{" "}
                    total)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={urlPage <= 1 || isFetching}
                      onClick={() =>
                        pushQueryParams({ page: Math.max(1, urlPage - 1) })
                      }
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={urlPage >= totalPages || isFetching}
                      onClick={() => pushQueryParams({ page: urlPage + 1 })}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PublicJobsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <JobsPageSkeleton />
        </div>
      }
    >
      <JobsDirectoryContent />
    </Suspense>
  );
}
