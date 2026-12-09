"use client";

import {
  AlertCircle,
  ArrowRight,
  Building2,
  MapPin,
  Search,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetApprovedCompaniesQuery } from "@/features/company/companyApi";
import { JobCard } from "@/features/jobs/components/JobCard";
import { useGetPublicJobsQuery } from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";

function getCompanyInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function HomePage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: jobsRes,
    isLoading: isJobsLoading,
    isError: isJobsError,
    error: jobsError,
    refetch: refetchJobs,
  } = useGetPublicJobsQuery({
    page: 1,
    limit: 6,
    sort: "newest",
  });

  const {
    data: companiesRes,
    isLoading: isCompaniesLoading,
    isError: isCompaniesError,
    error: companiesError,
    refetch: refetchCompanies,
  } = useGetApprovedCompaniesQuery({
    page: 1,
    limit: 6,
  });

  const latestJobs = jobsRes?.data ?? [];
  const topCompanies = companiesRes?.data ?? [];

  const showLatestJobsSection =
    isJobsLoading || isJobsError || latestJobs.length > 0;
  const showTopCompaniesSection =
    isCompaniesLoading || isCompaniesError || topCompanies.length > 0;

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    router.push(
      trimmed ? `/jobs?search=${encodeURIComponent(trimmed)}` : "/jobs"
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="space-y-12">
        <section className="space-y-6">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">Job Portal &amp; ATS</Badge>
              </div>
              <CardTitle className="text-2xl sm:text-3xl">
                Find your next role or manage hiring in one place
              </CardTitle>
              <CardDescription className="text-base">
                Multi-company job portal and applicant tracking system for
                candidates, employers, and platform admins.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <form
                onSubmit={handleSearch}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by job title, skill, or location..."
                    className="h-10 pl-9"
                    aria-label="Search jobs"
                  />
                </div>
                <Button type="submit" size="lg">
                  <span>Search Jobs</span>
                  <ArrowRight className="size-4" />
                </Button>
              </form>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/jobs" />}
                >
                  Browse All Open Jobs
                </Button>
                <Button
                  variant="ghost"
                  nativeButton={false}
                  render={<Link href="/register" />}
                >
                  Create Account
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserCheck className="size-4 text-primary" />
                  <span>For Candidates</span>
                </CardTitle>
                <CardDescription>
                  Search verified openings, build your profile, upload your CV,
                  and track every application stage in real time.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="size-4 text-primary" />
                  <span>For Employers</span>
                </CardTitle>
                <CardDescription>
                  Create your company workspace, publish jobs, and move
                  applicants through your hiring pipeline.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        {showLatestJobsSection && (
          <section className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Latest Jobs
                </h2>
                <p className="text-sm text-muted-foreground">
                  Fresh openings recently published by verified companies.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/jobs" />}
              >
                View All Jobs
                <ArrowRight className="size-3.5" />
              </Button>
            </div>

            {isJobsLoading ? (
              <div className="grid gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Card key={index}>
                    <CardContent className="space-y-3 pt-6">
                      <Skeleton className="h-6 w-2/3" />
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-4 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : isJobsError ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Could not load latest jobs</AlertTitle>
                <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    {getApiErrorMessage(jobsError, "Failed to load jobs.")}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetchJobs()}
                  >
                    Retry
                  </Button>
                </AlertDescription>
              </Alert>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {latestJobs.map((job) => (
                  <JobCard key={job._id} job={job} />
                ))}
              </div>
            )}
          </section>
        )}

        {showTopCompaniesSection && (
          <section className="space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Top Companies
              </h2>
              <p className="text-sm text-muted-foreground">
                Verified employers actively hiring on HireFlow.
              </p>
            </div>

            {isCompaniesLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Card key={index}>
                    <CardHeader className="flex flex-row items-center gap-3">
                      <Skeleton className="size-11 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-4 w-24" />
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : isCompaniesError ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Could not load companies</AlertTitle>
                <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    {getApiErrorMessage(
                      companiesError,
                      "Failed to load companies."
                    )}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetchCompanies()}
                  >
                    Retry
                  </Button>
                </AlertDescription>
              </Alert>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {topCompanies.map((company) => (
                  <Link
                    key={company._id}
                    href={`/companies/${company.slug}`}
                    className="group block"
                  >
                    <Card className="h-full transition-colors group-hover:border-primary/40">
                      <CardHeader className="flex flex-row items-start gap-3">
                        <Avatar className="size-11 border border-border">
                          <AvatarImage src={company.logo} alt={company.name} />
                          <AvatarFallback>
                            {getCompanyInitials(company.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 space-y-1">
                          <CardTitle className="truncate text-base group-hover:text-primary group-hover:underline">
                            {company.name}
                          </CardTitle>
                          {company.industry && (
                            <CardDescription className="truncate">
                              {company.industry}
                            </CardDescription>
                          )}
                          {company.location && (
                            <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="size-3 shrink-0" />
                              <span className="truncate">
                                {company.location}
                              </span>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
