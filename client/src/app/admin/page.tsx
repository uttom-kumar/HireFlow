"use client";

import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  useGetAdminCompaniesQuery,
  useGetAdminJobsQuery,
  useGetAdminUsersQuery,
} from "@/features/admin/adminApi";
import { getApiErrorMessage } from "@/lib/apiClient";

export default function AdminDashboardPage() {
  const {
    data: pendingCompaniesRes,
    isLoading: isCompaniesLoading,
    isError: isCompaniesError,
    error: companiesError,
  } = useGetAdminCompaniesQuery({
    page: 1,
    limit: 1,
    verifyStatus: "PENDING",
  });

  const {
    data: usersRes,
    isLoading: isUsersLoading,
    isError: isUsersError,
    error: usersError,
  } = useGetAdminUsersQuery({
    page: 1,
    limit: 1,
  });

  const {
    data: jobsRes,
    isLoading: isJobsLoading,
    isError: isJobsError,
    error: jobsError,
  } = useGetAdminJobsQuery({
    page: 1,
    limit: 1,
    moderationStatus: "HIDDEN",
  });

  const pendingCompaniesCount = pendingCompaniesRes?.meta?.total ?? 0;
  const totalUsersCount = usersRes?.meta?.total ?? 0;
  const hiddenJobsCount = jobsRes?.meta?.total ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform administration — verify companies, manage users, and oversee
          activity.
        </p>
      </div>

      {(isCompaniesError || isUsersError || isJobsError) && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Some metrics could not be loaded</AlertTitle>
          <AlertDescription>
            {getApiErrorMessage(
              companiesError ?? usersError ?? jobsError,
              "Unable to fetch admin overview statistics."
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Companies</CardDescription>
            {isCompaniesLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <CardTitle className="text-3xl font-bold">
                {pendingCompaniesCount}
              </CardTitle>
            )}
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Awaiting verification review</span>
            <Button
              variant="link"
              size="xs"
              nativeButton={false}
              render={<Link href="/admin/companies" />}
            >
              Review
              <ArrowRight className="size-3" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Platform Users</CardDescription>
            {isUsersLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <CardTitle className="text-3xl font-bold">
                {totalUsersCount}
              </CardTitle>
            )}
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Total registered accounts</span>
            <Button
              variant="link"
              size="xs"
              nativeButton={false}
              render={<Link href="/admin/users" />}
            >
              Manage
              <ArrowRight className="size-3" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Hidden Jobs</CardDescription>
            {isJobsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <CardTitle className="text-3xl font-bold">
                {hiddenJobsCount}
              </CardTitle>
            )}
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Jobs hidden via moderation</span>
            <Button
              variant="link"
              size="xs"
              nativeButton={false}
              render={<Link href="/admin/jobs" />}
            >
              Moderate
              <ArrowRight className="size-3" />
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick Actions</CardTitle>
          <CardDescription>
            Jump directly to company verification or platform user controls.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant="default"
            nativeButton={false}
            render={<Link href="/admin/companies" />}
          >
            <Building2 className="size-4" />
            Review Pending Companies
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin/users" />}
          >
            <Users className="size-4" />
            Manage Platform Users
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin/jobs" />}
          >
            <Briefcase className="size-4" />
            Moderate Jobs
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin/analytics" />}
          >
            <BarChart3 className="size-4" />
            Platform Analytics
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
