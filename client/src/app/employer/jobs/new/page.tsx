"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { AlertCircle, ArrowLeft, Building2, Clock, Plus } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMyCompanyQuery } from "@/features/company/companyApi";
import { JobForm } from "@/features/jobs/components/JobForm";

export default function NewEmployerJobPage() {
  const {
    data: companyRes,
    isLoading,
    isError,
    error,
  } = useGetMyCompanyQuery();

  const company = companyRes?.data;
  const errorStatus = (error as FetchBaseQueryError | undefined)?.status;
  const isCompanyMissing =
    !isLoading && (errorStatus === 404 || (!isError && !company));

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isCompanyMissing) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/employer/jobs" />}
        >
          <ArrowLeft className="size-4" />
          Back to My Jobs
        </Button>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Building2 className="size-6" />
            </div>
            <CardTitle className="text-base">
              Create your company profile first
            </CardTitle>
            <CardDescription className="mt-1 max-w-md">
              A company profile is required before creating job postings.
            </CardDescription>
            <Button
              className="mt-5"
              nativeButton={false}
              render={<Link href="/employer/company" />}
            >
              <Plus className="size-4" />
              Create Company Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/employer/jobs" />}
        >
          <ArrowLeft className="size-4" />
          Back to My Jobs
        </Button>
      </div>

      {company?.verifyStatus === "PENDING" && (
        <Alert>
          <Clock className="size-4" />
          <AlertTitle>Company verification pending</AlertTitle>
          <AlertDescription>
            You can save this job as a Draft now. Publishing will be enabled once
            an admin approves {company.name}.
          </AlertDescription>
        </Alert>
      )}

      {company?.verifyStatus === "REJECTED" && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Company verification rejected</AlertTitle>
          <AlertDescription>
            You can still save a draft job, but you cannot publish until your
            company is approved.
            {company.rejectReason ? ` Reason: ${company.rejectReason}` : ""}
          </AlertDescription>
        </Alert>
      )}

      <JobForm />
    </div>
  );
}
