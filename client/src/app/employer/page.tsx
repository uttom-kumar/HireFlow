"use client";

import Link from "next/link";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { Building2 } from "lucide-react";
import { DashboardOverview } from "@/components/shared/DashboardOverview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetMyCompanyQuery } from "@/features/company/companyApi";

export default function EmployerDashboardPage() {
  const { data, isLoading, error } = useGetMyCompanyQuery();
  const statusCode = (error as FetchBaseQueryError | undefined)?.status;
  const company = data?.data;

  const companyStatusValue = isLoading
    ? "Loading..."
    : company
      ? company.verifyStatus
      : statusCode === 404
        ? "Not Created"
        : "Unavailable";

  const companyStatusHelper = company
    ? `${company.name} (${company.slug})`
    : "Create your company profile for admin approval";

  return (
    <div className="space-y-6">
      <DashboardOverview
        heading="Welcome"
        subtitle="Employer workspace — manage your company, job posts, and hiring pipeline"
        stats={[
          {
            label: "Company Status",
            value: companyStatusValue,
            helper: companyStatusHelper,
          },
          {
            label: "Active Jobs",
            value: "0",
            helper: "Published job openings will appear here",
          },
          {
            label: "Applicants",
            value: "0",
            helper: "Candidate applications across your jobs",
          },
        ]}
        emptyTitle={
          company
            ? `Company: ${company.name} (${company.verifyStatus})`
            : "Set up your company profile"
        }
        emptyDescription={
          company
            ? "Manage your company profile or start creating jobs once your workspace is ready."
            : "Create your company profile first so an admin can verify it and unlock job publishing."
        }
      />

      <div className="mx-auto max-w-5xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4 text-primary" />
              <span>Company Workspace</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button render={<Link href="/employer/company" />}>
              {company ? "Manage Company Profile" : "Create Company Profile"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
