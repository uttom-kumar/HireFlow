"use client";

import {
  AlertCircle,
  ArrowRight,
  History,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetAdminAuditLogsQuery } from "@/features/admin/adminApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import type {
  AdminAuditLogItem,
  AdminJobUserSummary,
  AuditAction,
  AuditTargetType,
} from "@/types/admin.types";

type ActionFilter = "ALL" | AuditAction;
type TargetFilter = "ALL" | AuditTargetType;

const PAGE_LIMIT = 10;

const ACTION_LABELS: Record<ActionFilter, string> = {
  ALL: "All Actions",
  COMPANY_APPROVED: "Company Approved",
  COMPANY_REJECTED: "Company Rejected",
  USER_BLOCKED: "User Blocked",
  USER_UNBLOCKED: "User Unblocked",
  JOB_HIDDEN: "Job Hidden",
  JOB_RESTORED: "Job Restored",
};

const TARGET_LABELS: Record<TargetFilter, string> = {
  ALL: "All Targets",
  COMPANY: "Company",
  USER: "User",
  JOB: "Job",
};

const ACTION_BADGE_STYLES: Record<AuditAction, string> = {
  COMPANY_APPROVED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  USER_UNBLOCKED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  JOB_RESTORED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  COMPANY_REJECTED:
    "border-destructive/30 bg-destructive/10 text-destructive",
  USER_BLOCKED: "border-destructive/30 bg-destructive/10 text-destructive",
  JOB_HIDDEN:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

function formatDateTime(isoDate?: string): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getActorDisplay(actorId: string | AdminJobUserSummary): {
  name: string;
  email: string;
} {
  if (typeof actorId === "string") {
    return { name: "Admin", email: "" };
  }
  return {
    name: actorId.name || actorId.username || "Admin",
    email: actorId.email || "",
  };
}

export default function AdminAuditLogsPage() {
  const [actionFilter, setActionFilter] = useState<ActionFilter>("ALL");
  const [targetFilter, setTargetFilter] = useState<TargetFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAdminAuditLogsQuery({
    page,
    limit: PAGE_LIMIT,
    ...(actionFilter !== "ALL" ? { action: actionFilter } : {}),
    ...(targetFilter !== "ALL" ? { targetType: targetFilter } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const logs: AdminAuditLogItem[] = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const totalCount = meta?.total ?? logs.length;

  const hasFilters =
    actionFilter !== "ALL" ||
    targetFilter !== "ALL" ||
    Boolean(debouncedSearch);

  const handleResetFilters = () => {
    setActionFilter("ALL");
    setTargetFilter("ALL");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Admin Audit Logs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            History of company verifications, user status updates, and job
            moderation decisions.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          {isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          <span>Refresh</span>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">Activity Trail</CardTitle>
              <CardDescription>
                {totalCount} {totalCount === 1 ? "entry" : "entries"} recorded
              </CardDescription>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative min-w-52 flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search target or reason..."
                  className="pl-8"
                />
              </div>

              <Select
                value={actionFilter}
                onValueChange={(value) => {
                  setActionFilter((value as ActionFilter) || "ALL");
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="All Actions">
                    {ACTION_LABELS[actionFilter]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ACTION_LABELS) as ActionFilter[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {ACTION_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={targetFilter}
                onValueChange={(value) => {
                  setTargetFilter((value as TargetFilter) || "ALL");
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-36">
                  <SelectValue placeholder="All Targets">
                    {TARGET_LABELS[targetFilter]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TARGET_LABELS) as TargetFilter[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {TARGET_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} className="h-14 w-full" />
              ))}
            </div>
          ) : isError ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Unable to load audit logs</AlertTitle>
              <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  {getApiErrorMessage(error, "Failed to fetch audit logs.")}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isFetching}
                  onClick={() => refetch()}
                >
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <History className="size-6" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No audit logs found
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {hasFilters
                  ? "No entries match your active filters. Try clearing or adjusting your filters."
                  : "Admin actions like company approval, user blocking, and job moderation will appear here."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Details &amp; Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((entry) => {
                      const actor = getActorDisplay(entry.actorId);
                      const prevStatus = entry.metadata?.previousStatus;
                      const nextStatus = entry.metadata?.nextStatus;

                      return (
                        <TableRow key={entry._id}>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {formatDateTime(entry.createdAt)}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs font-medium text-foreground">
                              {actor.name}
                            </div>
                            {actor.email && (
                              <div className="text-[11px] text-muted-foreground">
                                {actor.email}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[11px] font-medium",
                                ACTION_BADGE_STYLES[entry.action]
                              )}
                            >
                              {ACTION_LABELS[entry.action]}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Badge variant="secondary" className="text-[10px]">
                                {entry.targetType}
                              </Badge>
                              <span className="max-w-52 truncate text-xs font-medium text-foreground">
                                {entry.targetLabel}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-72">
                            {prevStatus && nextStatus && (
                              <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <span>{prevStatus}</span>
                                <ArrowRight className="size-3" />
                                <span className="font-medium text-foreground">
                                  {nextStatus}
                                </span>
                              </div>
                            )}
                            {entry.reason && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                Reason: {entry.reason}
                              </p>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || isFetching}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages || isFetching}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
