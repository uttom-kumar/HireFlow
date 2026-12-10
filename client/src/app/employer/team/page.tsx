"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InviteMemberDialog } from "@/features/company/components/InviteMemberDialog";
import {
  useGetCompanyMembersQuery,
  useGetMyCompanyQuery,
  useGetMyInvitationsQuery,
  useInviteCompanyMemberMutation,
  useRemoveCompanyMemberMutation,
  useRespondToInvitationMutation,
} from "@/features/company/companyApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { getSafeHttpUrl } from "@/lib/utils";
import type { ICompanyInvitation, ICompanyMember } from "@/types/company.types";

function getInitials(name?: string): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(isoDate?: string): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getMemberDisplay(member: ICompanyMember) {
  if (typeof member.userId === "string") {
    return { name: member.userId, email: "", avatar: undefined };
  }
  return {
    name: member.userId.name || member.userId.username || "Team Member",
    email: member.userId.email || "",
    avatar: getSafeHttpUrl(member.userId.avatar) ?? undefined,
  };
}

function getInvitationCompany(invitation: ICompanyInvitation) {
  if (typeof invitation.companyId === "string") {
    return {
      name: invitation.companyId,
      industry: "",
      location: "",
      verifyStatus: undefined,
    };
  }
  return {
    name: invitation.companyId.name || "Company",
    industry: invitation.companyId.industry || "",
    location: invitation.companyId.location || "",
    verifyStatus: invitation.companyId.verifyStatus,
  };
}

function getInviterText(inviter: ICompanyInvitation["invitedBy"]): string {
  if (!inviter || typeof inviter === "string") return "";
  return inviter.name || inviter.email || "";
}

export default function EmployerTeamPage() {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<ICompanyMember | null>(null);
  const [respondTarget, setRespondTarget] = useState<{
    invitation: ICompanyInvitation;
    action: "ACCEPT" | "DECLINE";
  } | null>(null);

  const {
    data: companyRes,
    isLoading: isCompanyLoading,
    isError: isCompanyError,
    error: companyError,
    refetch: refetchCompany,
  } = useGetMyCompanyQuery();

  const companyStatusCode = (companyError as FetchBaseQueryError | undefined)
    ?.status;
  const hasNoCompany = isCompanyError && companyStatusCode === 404;
  const company = companyRes?.data;

  const {
    data: membersRes,
    isLoading: isMembersLoading,
    isFetching: isMembersFetching,
    isError: isMembersError,
    error: membersError,
    refetch: refetchMembers,
  } = useGetCompanyMembersQuery(undefined, {
    skip: !company,
  });

  const {
    data: invitationsRes,
    isLoading: isInvitationsLoading,
    isFetching: isInvitationsFetching,
    isError: isInvitationsError,
    error: invitationsError,
    refetch: refetchInvitations,
  } = useGetMyInvitationsQuery(undefined, {
    skip: isCompanyLoading || Boolean(company),
  });

  const [inviteMember, { isLoading: isInviting }] =
    useInviteCompanyMemberMutation();
  const [removeMember, { isLoading: isRemoving }] =
    useRemoveCompanyMemberMutation();
  const [respondToInvitation, { isLoading: isResponding }] =
    useRespondToInvitationMutation();

  const handleInviteSubmit = async (email: string) => {
    if (!company) return;
    try {
      const res = await inviteMember({ companyId: company._id, email }).unwrap();
      toast.success(res.message || "Invitation sent successfully.");
      setInviteOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send invitation."));
    }
  };

  const handleConfirmRemove = async () => {
    if (!company || !removeTarget) return;
    try {
      const res = await removeMember({
        companyId: company._id,
        memberId: removeTarget._id,
      }).unwrap();
      toast.success(res.message || "Team member removed.");
      setRemoveTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to remove team member."));
    }
  };

  const handleConfirmRespond = async () => {
    if (!respondTarget) return;
    try {
      const res = await respondToInvitation({
        invitationId: respondTarget.invitation._id,
        action: respondTarget.action,
      }).unwrap();
      toast.success(
        res.message ||
          (respondTarget.action === "ACCEPT"
            ? "You have joined the company team."
            : "Invitation declined.")
      );
      setRespondTarget(null);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to process team invitation.")
      );
    }
  };

  if (isCompanyLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isCompanyError && !hasNoCompany) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load team workspace</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(companyError, "Failed to fetch company.")}
            </span>
            <Button variant="outline" size="sm" onClick={() => refetchCompany()}>
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Case 1: Employer does not belong to a company yet -> show Invitations or Create Company prompt
  if (hasNoCompany || !company) {
    const invitations = invitationsRes?.data ?? [];

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Team &amp; Invitations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Accept a recruiter invitation from an existing company or create
            your own company workspace.
          </p>
        </div>

        {isInvitationsLoading ? (
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ) : isInvitationsError ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Failed to load invitations</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {getApiErrorMessage(
                  invitationsError,
                  "Unable to fetch pending invitations."
                )}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={isInvitationsFetching}
                onClick={() => refetchInvitations()}
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : invitations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Mail className="size-6" />
              </div>
              <CardTitle className="text-base">
                No company or pending invitations
              </CardTitle>
              <CardDescription className="mt-1 max-w-md">
                You are not part of a company team yet. Ask a company owner to
                invite your account email, or set up your own company profile.
              </CardDescription>
              <Button
                className="mt-5"
                nativeButton={false}
                render={<Link href="/employer/company" />}
              >
                <Building2 className="size-4" />
                Create Company Profile
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {invitations.map((invitation) => {
              const invitedCompany = getInvitationCompany(invitation);
              const inviterText = getInviterText(invitation.invitedBy);
              const metaText = [invitedCompany.industry, invitedCompany.location]
                .filter(Boolean)
                .join(" • ");

              return (
                <Card key={invitation._id}>
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-lg">
                          {invitedCompany.name}
                        </CardTitle>
                        <StatusBadge status={invitation.role} />
                        {invitedCompany.verifyStatus && (
                          <StatusBadge status={invitedCompany.verifyStatus} />
                        )}
                      </div>
                      <CardDescription>
                        {metaText ? `${metaText} • ` : ""}
                        {inviterText
                          ? `Invited by ${inviterText}`
                          : "Company recruiter invitation"}
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={isResponding}
                        onClick={() =>
                          setRespondTarget({ invitation, action: "ACCEPT" })
                        }
                      >
                        <CheckCircle2 className="size-3.5" />
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isResponding}
                        onClick={() =>
                          setRespondTarget({ invitation, action: "DECLINE" })
                        }
                      >
                        <XCircle className="size-3.5" />
                        Decline
                      </Button>
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        )}

        <AlertDialog
          open={Boolean(respondTarget)}
          onOpenChange={(open) => {
            if (!open && !isResponding) setRespondTarget(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {respondTarget?.action === "ACCEPT"
                  ? "Accept Team Invitation"
                  : "Decline Team Invitation"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {respondTarget
                  ? respondTarget.action === "ACCEPT"
                    ? `Join "${getInvitationCompany(respondTarget.invitation).name}" as an active Recruiter? You will be able to create and manage jobs and review applicants for this company.`
                    : `Decline the invitation from "${getInvitationCompany(respondTarget.invitation).name}"?`
                  : "Confirm invitation response."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isResponding}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                variant={
                  respondTarget?.action === "DECLINE"
                    ? "destructive"
                    : "default"
                }
                disabled={isResponding}
                onClick={handleConfirmRespond}
              >
                {isResponding && <Loader2 className="size-4 animate-spin" />}
                {respondTarget?.action === "ACCEPT"
                  ? "Accept & Join"
                  : "Decline"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  // Case 2: Employer belongs to a company (OWNER or RECRUITER)
  const members = membersRes?.data ?? [];
  const isOwner = company.myRole !== "RECRUITER";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Team Management
            </h1>
            <StatusBadge status={company.myRole ?? "OWNER"} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage recruiters collaborating on{" "}
            <span className="font-medium text-foreground">{company.name}</span>.
          </p>
        </div>

        {isOwner && (
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="size-4" />
            Invite Recruiter
          </Button>
        )}
      </div>

      {!isOwner && (
        <Alert>
          <ShieldCheck className="size-4" />
          <AlertTitle>Recruiter Access</AlertTitle>
          <AlertDescription>
            You are an active Recruiter on this company. You can manage jobs
            and applicants, while only the company Owner can invite or remove
            team members.
          </AlertDescription>
        </Alert>
      )}

      {isMembersLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </CardContent>
        </Card>
      ) : isMembersError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load team members</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(membersError, "Failed to fetch team list.")}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={isMembersFetching}
              onClick={() => refetchMembers()}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : members.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-6" />
            </div>
            <CardTitle className="text-base">No team members found</CardTitle>
            <CardDescription className="mt-1 max-w-md">
              Invite recruiters to help review applicants and manage job
              postings.
            </CardDescription>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <CardTitle className="text-base">Company Members</CardTitle>
                <CardDescription>
                  {members.length} {members.length === 1 ? "member" : "members"}{" "}
                  in workspace
                </CardDescription>
              </div>
              {isMembersFetching && (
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
                    <TableHead>Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined / Invited</TableHead>
                    {isOwner && (
                      <TableHead className="text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => {
                    const display = getMemberDisplay(member);
                    const isMemberOwner = member.role === "OWNER";

                    return (
                      <TableRow key={member._id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9 shrink-0">
                              {display.avatar && (
                                <AvatarImage
                                  src={display.avatar}
                                  alt={display.name}
                                />
                              )}
                              <AvatarFallback>
                                {getInitials(display.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium text-foreground">
                                {display.name}
                              </div>
                              {display.email && (
                                <div className="text-xs text-muted-foreground">
                                  {display.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={member.role} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={member.status} />
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="size-3" />
                            {formatDate(member.joinedAt ?? member.createdAt)}
                          </span>
                        </TableCell>
                        {isOwner && (
                          <TableCell className="text-right">
                            {!isMemberOwner ? (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isRemoving}
                                onClick={() => setRemoveTarget(member)}
                              >
                                <Trash2 className="size-3.5" />
                                {member.status === "INVITED"
                                  ? "Revoke"
                                  : "Remove"}
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Owner
                              </span>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-3 md:hidden">
            {members.map((member) => {
              const display = getMemberDisplay(member);
              const isMemberOwner = member.role === "OWNER";

              return (
                <Card key={member._id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9 shrink-0">
                          {display.avatar && (
                            <AvatarImage
                              src={display.avatar}
                              alt={display.name}
                            />
                          )}
                          <AvatarFallback>
                            {getInitials(display.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-base">
                            {display.name}
                          </CardTitle>
                          {display.email && (
                            <CardDescription>{display.email}</CardDescription>
                          )}
                        </div>
                      </div>
                      <StatusBadge status={member.status} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={member.role} />
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="size-3" />
                        {formatDate(member.joinedAt ?? member.createdAt)}
                      </span>
                    </div>

                    {isOwner && !isMemberOwner && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={isRemoving}
                        onClick={() => setRemoveTarget(member)}
                      >
                        <Trash2 className="size-3.5" />
                        {member.status === "INVITED"
                          ? "Revoke Invite"
                          : "Remove Member"}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <InviteMemberDialog
        open={inviteOpen}
        companyName={company.name}
        isSubmitting={isInviting}
        onOpenChange={setInviteOpen}
        onSubmit={handleInviteSubmit}
      />

      <AlertDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open && !isRemoving) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {removeTarget?.status === "INVITED"
                ? "Revoke Invitation"
                : "Remove Team Member"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget
                ? removeTarget.status === "INVITED"
                  ? `Cancel the pending recruiter invitation for ${getMemberDisplay(removeTarget).email || getMemberDisplay(removeTarget).name}?`
                  : `Remove ${getMemberDisplay(removeTarget).name} from ${company.name}? They will immediately lose access to company jobs and applicants.`
                : "Confirm removal?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isRemoving}
              onClick={handleConfirmRemove}
            >
              {isRemoving && <Loader2 className="size-4 animate-spin" />}
              {removeTarget?.status === "INVITED"
                ? "Revoke Invite"
                : "Remove Member"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
