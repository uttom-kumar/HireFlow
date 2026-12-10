"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { BarChart3, Briefcase, Building2, Plus } from "lucide-react";
import Link from "next/link";
import { DashboardOverview } from "@/components/shared/DashboardOverview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetMyCompanyQuery } from "@/features/company/companyApi";
import { useGetMyCompanyJobsQuery } from "@/features/jobs/jobApi";

export default function EmployerDashboardPage() {
  const { data, isLoading, error } = useGetMyCompanyQuery();
  const statusCode = (error as FetchBaseQueryError | undefined)?.status;
  const company = data?.data;

  const { data: publishedJobsRes, isLoading: isJobsLoading } =
    useGetMyCompanyJobsQuery(
      { page: 1, limit: 1, status: "PUBLISHED" },
      { skip: isLoading || !company }
    );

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

  const activeJobsValue = !company
    ? "0"
    : isJobsLoading
      ? "Loading..."
      : String(publishedJobsRes?.meta?.total ?? 0);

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
            value: activeJobsValue,
            helper: "Currently published job openings",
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
            ? "Manage your company profile, create draft jobs, or publish openings once approved."
            : "Create your company profile first so an admin can verify it and unlock job publishing."
        }
      />

      <div className="mx-auto max-w-5xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4 text-primary" />
              <span>Quick Actions</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button
              nativeButton={false}
              render={<Link href="/employer/company" />}
            >
              {company ? "Manage Company Profile" : "Create Company Profile"}
            </Button>

            {company && (
              <>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/employer/jobs" />}
                >
                  <Briefcase className="size-4" />
                  <span>Manage My Jobs</span>
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/employer/jobs/new" />}
                >
                  <Plus className="size-4" />
                  <span>Post New Job</span>
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/employer/analytics" />}
                >
                  <BarChart3 className="size-4" />
                  <span>View Analytics</span>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
