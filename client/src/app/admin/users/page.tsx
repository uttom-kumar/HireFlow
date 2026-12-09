"use client";

import {
  AlertCircle,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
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
import {
  useGetAdminUsersQuery,
  useUpdateUserStatusMutation,
} from "@/features/admin/adminApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { useAppSelector } from "@/store/hooks";
import type { AdminUserItem } from "@/types/admin.types";
import type { AccountStatus, Role } from "@/types/auth.types";

type RoleFilter = "ALL" | Role;
type TargetAccountStatus = Extract<AccountStatus, "ACTIVE" | "BLOCKED">;

const PAGE_LIMIT = 10;

const ROLE_LABELS: Record<RoleFilter, string> = {
  ALL: "All Roles",
  CANDIDATE: "Candidate",
  EMPLOYER: "Employer",
  SUPER_ADMIN: "Super Admin",
};

function isRoleFilter(value: unknown): value is RoleFilter {
  return (
    value === "ALL" ||
    value === "CANDIDATE" ||
    value === "EMPLOYER" ||
    value === "SUPER_ADMIN"
  );
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAppSelector((state) => state.auth);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [page, setPage] = useState(1);
  const [statusTarget, setStatusTarget] = useState<{
    user: AdminUserItem;
    nextStatus: TargetAccountStatus;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAdminUsersQuery({
    page,
    limit: PAGE_LIMIT,
    role: roleFilter === "ALL" ? undefined : roleFilter,
    search: debouncedSearch || undefined,
  });

  const [updateUserStatus, { isLoading: isUpdating }] =
    useUpdateUserStatusMutation();

  const users = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? users.length;

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPage(1);
  };

  const handleRoleChange = (value: string | null) => {
    if (!isRoleFilter(value)) return;
    setRoleFilter(value);
    setPage(1);
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return;
    const { user, nextStatus } = statusTarget;

    try {
      const res = await updateUserStatus({
        id: user._id,
        accountStatus: nextStatus,
      }).unwrap();
      toast.success(
        res.message ||
          `User "${user.name}" is now ${nextStatus.toLowerCase()}`
      );
      setStatusTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update user status"));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Users Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search platform accounts, filter by role, and block or reactivate
          users.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name, email, or username..."
            className="pl-8"
            aria-label="Search users"
          />
        </div>

        <Select value={roleFilter} onValueChange={handleRoleChange}>
          <SelectTrigger className="w-full sm:w-48" aria-label="Filter by role">
            <SelectValue>{ROLE_LABELS[roleFilter]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Roles</SelectItem>
            <SelectItem value="CANDIDATE">Candidate</SelectItem>
            <SelectItem value="EMPLOYER">Employer</SelectItem>
            <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64" />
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
          <AlertTitle>Unable to load users</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{getApiErrorMessage(error, "Failed to fetch users.")}</span>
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
      ) : users.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-6" />
            </div>
            <CardTitle className="text-base">No users found</CardTitle>
            <CardDescription className="mt-1 max-w-md">
              No accounts match your current search or role filter.
            </CardDescription>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <CardTitle className="text-base">Platform Accounts</CardTitle>
                <CardDescription>
                  Showing {users.length} of {totalCount} users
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
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => {
                    const isSelf = user._id === currentUser?._id;
                    const isBlocked = user.accountStatus === "BLOCKED";
                    const nextStatus: TargetAccountStatus = isBlocked
                      ? "ACTIVE"
                      : "BLOCKED";

                    return (
                      <TableRow key={user._id}>
                        <TableCell className="whitespace-normal">
                          <div className="flex items-center gap-2 font-medium text-foreground">
                            <span>{user.name}</span>
                            {isSelf && <Badge variant="secondary">You</Badge>}
                          </div>
                          {user.username && (
                            <div className="text-xs text-muted-foreground">
                              @{user.username}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="text-sm text-foreground">
                            {user.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {ROLE_LABELS[user.role] ?? user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={user.accountStatus} />
                        </TableCell>
                        <TableCell className="text-right">
                          {isSelf ? (
                            <Button size="sm" variant="outline" disabled>
                              Protected
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant={isBlocked ? "outline" : "destructive"}
                              disabled={isUpdating}
                              onClick={() =>
                                setStatusTarget({ user, nextStatus })
                              }
                            >
                              {isBlocked ? (
                                <>
                                  <ShieldCheck className="size-3.5" />
                                  Activate
                                </>
                              ) : (
                                <>
                                  <ShieldAlert className="size-3.5" />
                                  Block
                                </>
                              )}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-3 md:hidden">
            {users.map((user) => {
              const isSelf = user._id === currentUser?._id;
              const isBlocked = user.accountStatus === "BLOCKED";
              const nextStatus: TargetAccountStatus = isBlocked
                ? "ACTIVE"
                : "BLOCKED";

              return (
                <Card key={user._id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base">
                            {user.name}
                          </CardTitle>
                          {isSelf && <Badge variant="secondary">You</Badge>}
                        </div>
                        {user.username && (
                          <CardDescription>@{user.username}</CardDescription>
                        )}
                      </div>
                      <StatusBadge status={user.accountStatus} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="text-muted-foreground">{user.email}</div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">
                        {ROLE_LABELS[user.role] ?? user.role}
                      </Badge>

                      {isSelf ? (
                        <Button size="sm" variant="outline" disabled>
                          Protected
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant={isBlocked ? "outline" : "destructive"}
                          disabled={isUpdating}
                          onClick={() => setStatusTarget({ user, nextStatus })}
                        >
                          {isBlocked ? (
                            <>
                              <ShieldCheck className="size-3.5" />
                              Activate
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="size-3.5" />
                              Block
                            </>
                          )}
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
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.nextStatus === "BLOCKED"
                ? "Block User Account"
                : "Activate User Account"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.nextStatus === "BLOCKED"
                ? `Block "${statusTarget.user.name}" (${statusTarget.user.email})? They will not be able to log in or access protected routes.`
                : statusTarget
                  ? `Reactivate "${statusTarget.user.name}" (${statusTarget.user.email})? They will regain platform access.`
                  : "Confirm account status update."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={
                statusTarget?.nextStatus === "BLOCKED"
                  ? "destructive"
                  : "default"
              }
              disabled={isUpdating}
              onClick={handleConfirmStatusChange}
            >
              {isUpdating && <Loader2 className="size-4 animate-spin" />}
              {statusTarget?.nextStatus === "BLOCKED"
                ? "Confirm Block"
                : "Confirm Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
