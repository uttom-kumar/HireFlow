"use client";

import { useState } from "react";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  useGetMyCompanyQuery,
  useGetMyInvitationsQuery,
} from "@/features/company/companyApi";
import { CompanyForm } from "@/features/company/components/CompanyForm";
import { getApiErrorMessage } from "@/lib/apiClient";
import { getSafeHttpUrl } from "@/lib/utils";

export default function EmployerCompanyPage() {
  const { data, isLoading, isError, error, refetch } = useGetMyCompanyQuery();
  const [showCreateForm, setShowCreateForm] = useState(false);

  const statusCode = (error as FetchBaseQueryError | undefined)?.status;
  const isNotCreated = isError && statusCode === 404;
  const company = data?.data;

  const { data: invitationsRes } = useGetMyInvitationsQuery(undefined, {
    skip: isLoading || Boolean(company),
  });
  const pendingInvitesCount = invitationsRes?.data?.length ?? 0;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isError && !isNotCreated) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Failed to load company profile</AlertTitle>
          <AlertDescription>
            {getApiErrorMessage(error, "Could not fetch your company details.")}
          </AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw />
          <span>Try Again</span>
        </Button>
      </div>
    );
  }

  if (isNotCreated || !company) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Company Profile
          </h1>
          <p className="text-sm text-muted-foreground">
            Set up your company workspace to get verified and start publishing
            jobs.
          </p>
        </div>

        {pendingInvitesCount > 0 && (
          <Alert>
            <Mail className="size-4" />
            <AlertTitle>Pending Team Invitation</AlertTitle>
            <AlertDescription className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span>
                You have {pendingInvitesCount} pending recruiter{" "}
                {pendingInvitesCount === 1 ? "invitation" : "invitations"}.
                Accept an invitation instead of creating a new company.
              </span>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/employer/team" />}
              >
                <Users className="size-3.5" />
                View Invitations
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {!showCreateForm ? (
          <Card>
            <CardHeader className="items-center text-center">
              <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Building2 className="size-6" />
              </div>
              <CardTitle>No company profile yet</CardTitle>
              <CardDescription className="max-w-md">
                Each employer can create one company profile. Once submitted,
                an admin will verify your company before you can publish jobs.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Button size="lg" onClick={() => setShowCreateForm(true)}>
                <Plus />
                <span>Create Company Profile</span>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <CompanyForm
            onCancel={() => setShowCreateForm(false)}
            onSuccess={() => setShowCreateForm(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {company.name}
            </h1>
            <StatusBadge status={company.verifyStatus} />
          </div>
          <p className="text-sm text-muted-foreground">
            Slug:{" "}
            <span className="font-mono text-foreground">{company.slug}</span>
          </p>
        </div>
      </div>

      {company.verifyStatus === "PENDING" && (
        <Alert>
          <Clock />
          <AlertTitle>Pending Admin Verification</AlertTitle>
          <AlertDescription>
            Your company profile is currently under review. You can create draft
            jobs, and job publishing will be enabled once approved.
          </AlertDescription>
        </Alert>
      )}

      {company.verifyStatus === "APPROVED" && (
        <Alert className="border-success/30 bg-success/10 text-success">
          <CheckCircle2 />
          <AlertTitle>Company Approved</AlertTitle>
          <AlertDescription className="text-success">
            Your company is verified. You can now publish jobs and appear on
            public company listings.
          </AlertDescription>
        </Alert>
      )}

      {company.verifyStatus === "REJECTED" && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Verification Rejected</AlertTitle>
          <AlertDescription>
            Reason:{" "}
            {company.rejectReason ||
              "No reason provided. Please review and update your profile."}
          </AlertDescription>
        </Alert>
      )}

      {company.myRole === "RECRUITER" ? (
        <div className="space-y-4">
          <Alert>
            <ShieldCheck className="size-4" />
            <AlertTitle>Recruiter View (Read-only)</AlertTitle>
            <AlertDescription>
              You belong to this company as a Recruiter. Only the company Owner
              can update company profile details.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Avatar className="size-14 shrink-0">
                {getSafeHttpUrl(company.logo) && (
                  <AvatarImage
                    src={getSafeHttpUrl(company.logo) ?? undefined}
                    alt={company.name}
                  />
                )}
                <AvatarFallback>
                  {company.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-lg">{company.name}</CardTitle>
                <CardDescription>
                  {[company.industry, company.size].filter(Boolean).join(" • ") ||
                    "Company Profile"}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {company.location && (
                <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="size-4" />
                  <span>{company.location}</span>
                </div>
              )}
              {getSafeHttpUrl(company.website) && (
                <div>
                  <a
                    href={getSafeHttpUrl(company.website) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    {company.website}
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              )}
              {company.about && (
                <p className="whitespace-pre-line text-foreground">
                  {company.about}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <CompanyForm
          key={`${company._id}-${company.updatedAt ?? ""}`}
          company={company}
        />
      )}
    </div>
  );
}
