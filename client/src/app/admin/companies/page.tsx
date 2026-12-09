"use client";

import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  XCircle,
} from "lucide-react";
import { useState } from "react";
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
  useGetAdminCompaniesQuery,
  useVerifyCompanyMutation,
} from "@/features/admin/adminApi";
import { RejectCompanyDialog } from "@/features/admin/components/RejectCompanyDialog";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { AdminCompanyItem } from "@/types/admin.types";
import type { VerifyStatus } from "@/types/company.types";

type CompanyStatusTab = "ALL" | VerifyStatus;

const PAGE_LIMIT = 10;

const STATUS_TABS: Array<{ value: CompanyStatusTab; label: string }> = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

function isCompanyStatusTab(value: unknown): value is CompanyStatusTab {
  return (
    value === "ALL" ||
    value === "PENDING" ||
    value === "APPROVED" ||
    value === "REJECTED"
  );
}

function getOwnerDisplay(owner: AdminCompanyItem["ownerId"]) {
  if (typeof owner === "string") {
    return { name: owner, email: "" };
  }
  return {
    name: owner.name || owner.username || "Unknown owner",
    email: owner.email || "",
  };
}

export default function AdminCompaniesPage() {
  const [statusTab, setStatusTab] = useState<CompanyStatusTab>("PENDING");
  const [page, setPage] = useState(1);
  const [approveTarget, setApproveTarget] = useState<AdminCompanyItem | null>(
    null
  );
  const [rejectTarget, setRejectTarget] = useState<AdminCompanyItem | null>(
    null
  );

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAdminCompaniesQuery({
    page,
    limit: PAGE_LIMIT,
    verifyStatus: statusTab === "ALL" ? undefined : statusTab,
  });

  const [verifyCompany, { isLoading: isVerifying }] = useVerifyCompanyMutation();

  const companies = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? companies.length;

  const handleTabChange = (value: unknown) => {
    if (!isCompanyStatusTab(value)) return;
    setStatusTab(value);
    setPage(1);
  };

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    try {
      const res = await verifyCompany({
        id: approveTarget._id,
        status: "APPROVED",
      }).unwrap();
      toast.success(
        res.message || `"${approveTarget.name}" approved successfully`
      );
      setApproveTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to approve company"));
    }
  };

  const handleConfirmReject = async (
    companyId: string,
    rejectReason: string
  ) => {
    try {
      const res = await verifyCompany({
        id: companyId,
        status: "REJECTED",
        rejectReason,
      }).unwrap();
      toast.success(res.message || "Company rejected");
      setRejectTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to reject company"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Company Verification
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review employer company profiles and approve or reject verification
            requests.
          </p>
        </div>

        <Tabs value={statusTab} onValueChange={handleTabChange}>
          <TabsList>
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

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
          <AlertTitle>Unable to load companies</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(error, "Failed to fetch company list.")}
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
      ) : companies.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Building2 className="size-6" />
            </div>
            <CardTitle className="text-base">No companies found</CardTitle>
            <CardDescription className="mt-1 max-w-md">
              {statusTab === "ALL"
                ? "No companies have been registered on the platform yet."
                : `There are currently no ${statusTab.toLowerCase()} companies to display.`}
            </CardDescription>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <CardTitle className="text-base">Companies Queue</CardTitle>
                <CardDescription>
                  Showing {companies.length} of {totalCount} companies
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
                    <TableHead>Company</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Website</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companies.map((company) => {
                    const owner = getOwnerDisplay(company.ownerId);
                    const metaText = [company.industry, company.location]
                      .filter(Boolean)
                      .join(" • ");

                    return (
                      <TableRow key={company._id}>
                        <TableCell className="whitespace-normal">
                          <div className="font-medium text-foreground">
                            {company.name}
                          </div>
                          {metaText && (
                            <div className="text-xs text-muted-foreground">
                              {metaText}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="text-sm text-foreground">
                            {owner.name}
                          </div>
                          {owner.email && (
                            <div className="text-xs text-muted-foreground">
                              {owner.email}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {company.website ? (
                            <a
                              href={company.website}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                            >
                              Visit
                              <ExternalLink className="size-3.5" />
                            </a>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-xs whitespace-normal">
                          <StatusBadge status={company.verifyStatus} />
                          {company.verifyStatus === "REJECTED" &&
                            company.rejectReason && (
                              <p className="mt-1 text-xs text-destructive">
                                {company.rejectReason}
                              </p>
                            )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {company.verifyStatus !== "APPROVED" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isVerifying}
                                onClick={() => setApproveTarget(company)}
                              >
                                <CheckCircle2 className="size-3.5" />
                                Approve
                              </Button>
                            )}
                            {company.verifyStatus !== "REJECTED" && (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isVerifying}
                                onClick={() => setRejectTarget(company)}
                              >
                                <XCircle className="size-3.5" />
                                Reject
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
            {companies.map((company) => {
              const owner = getOwnerDisplay(company.ownerId);
              const metaText = [company.industry, company.location]
                .filter(Boolean)
                .join(" • ");

              return (
                <Card key={company._id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">
                          {company.name}
                        </CardTitle>
                        {metaText && (
                          <CardDescription>{metaText}</CardDescription>
                        )}
                      </div>
                      <StatusBadge status={company.verifyStatus} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <div className="text-xs font-medium text-muted-foreground">
                        Owner
                      </div>
                      <div className="text-foreground">{owner.name}</div>
                      {owner.email && (
                        <div className="text-xs text-muted-foreground">
                          {owner.email}
                        </div>
                      )}
                    </div>

                    {company.website && (
                      <div>
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          {company.website}
                          <ExternalLink className="size-3.5" />
                        </a>
                      </div>
                    )}

                    {company.verifyStatus === "REJECTED" &&
                      company.rejectReason && (
                        <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
                          Reason: {company.rejectReason}
                        </p>
                      )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      {company.verifyStatus !== "APPROVED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isVerifying}
                          onClick={() => setApproveTarget(company)}
                        >
                          <CheckCircle2 className="size-3.5" />
                          Approve
                        </Button>
                      )}
                      {company.verifyStatus !== "REJECTED" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isVerifying}
                          onClick={() => setRejectTarget(company)}
                        >
                          <XCircle className="size-3.5" />
                          Reject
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

      <AlertDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => {
          if (!open) setApproveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve Company</AlertDialogTitle>
            <AlertDialogDescription>
              {approveTarget
                ? `Approve "${approveTarget.name}"? Approved companies become publicly visible and can post jobs.`
                : "Confirm company approval."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isVerifying}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isVerifying}
              onClick={handleConfirmApprove}
            >
              {isVerifying && <Loader2 className="size-4 animate-spin" />}
              Confirm Approve
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <RejectCompanyDialog
        company={rejectTarget}
        isSubmitting={isVerifying}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        onConfirm={handleConfirmReject}
      />
    </div>
  );
}
