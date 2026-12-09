"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  ExternalLink,
  Globe,
  MapPin,
  RefreshCw,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCompanyBySlugQuery } from "@/features/company/companyApi";
import { JobCard } from "@/features/jobs/components/JobCard";
import { getApiErrorMessage } from "@/lib/apiClient";
import { getSafeHttpUrl } from "@/lib/utils";

function getCompanyInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function PublicCompanyProfilePage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";

  const {
    data: companyRes,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetCompanyBySlugQuery(slug, {
    skip: !slug,
  });

  const errorStatus = (error as FetchBaseQueryError | undefined)?.status;

  if (!isLoading && (errorStatus === 404 || errorStatus === 400)) {
    notFound();
  }

  const company = companyRes?.data;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-36" />
        <Card>
          <CardHeader className="flex flex-row items-center gap-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-52" />
              <Skeleton className="h-4 w-72" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !company) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8 sm:px-6">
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
          <AlertTitle>Unable to load company profile</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Failed to fetch company profile.")}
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

  const safeWebsite = getSafeHttpUrl(company.website);
  const openJobs = company.openJobs ?? [];
  const openJobCount = company.openJobCount ?? openJobs.length;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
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
            <div className="flex items-start gap-4">
              <Avatar className="size-16 border border-border">
                <AvatarImage src={company.logo} alt={company.name} />
                <AvatarFallback className="text-lg font-semibold">
                  {getCompanyInitials(company.name)}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-2xl sm:text-3xl">
                    {company.name}
                  </CardTitle>
                  <Badge variant="secondary">
                    {openJobCount} Open {openJobCount === 1 ? "Job" : "Jobs"}
                  </Badge>
                </div>

                {company.industry && (
                  <CardDescription className="text-base">
                    {company.industry}
                  </CardDescription>
                )}

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-sm text-muted-foreground">
                  {company.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {company.location}
                    </span>
                  )}
                  {company.size && (
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" />
                      {company.size} employees
                    </span>
                  )}
                  {safeWebsite && (
                    <a
                      href={safeWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <Globe className="size-3.5" />
                      Website
                      <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardHeader>

        {company.about && (
          <>
            <Separator />
            <CardContent className="space-y-2 pt-6">
              <h2 className="text-base font-semibold text-foreground">
                About {company.name}
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {company.about}
              </p>
            </CardContent>
          </>
        )}
      </Card>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Open Positions
            </h2>
            <p className="text-sm text-muted-foreground">
              Active job openings at {company.name}
            </p>
          </div>
        </div>

        {openJobs.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Briefcase className="size-6" />
              </div>
              <CardTitle className="text-base">
                No open positions right now
              </CardTitle>
              <CardDescription className="mt-1 max-w-md">
                {company.name} does not have any active job postings at the
                moment.
              </CardDescription>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {openJobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
