"use client";

import { Building2, Calendar, Eye, MapPin, ShieldAlert, Users } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import type { AdminJobItem } from "@/types/admin.types";

interface AdminJobPreviewDialogProps {
  job: AdminJobItem | null;
  onOpenChange: (open: boolean) => void;
}

const JOB_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "Full Time",
  PART_TIME: "Part Time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

const WORK_MODE_LABELS: Record<string, string> = {
  ONSITE: "Onsite",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};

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

function formatSalary(job: AdminJobItem): string {
  const salary = job.salary;
  if (!salary) return "Not specified";
  const currency = salary.currency ?? "BDT";
  const hiddenSuffix = salary.hidden ? " (Hidden from candidates)" : "";
  if (salary.min !== undefined && salary.max !== undefined) {
    return `${currency} ${salary.min.toLocaleString()} – ${salary.max.toLocaleString()}${hiddenSuffix}`;
  }
  if (salary.min !== undefined) {
    return `From ${currency} ${salary.min.toLocaleString()}${hiddenSuffix}`;
  }
  if (salary.max !== undefined) {
    return `Up to ${currency} ${salary.max.toLocaleString()}${hiddenSuffix}`;
  }
  return salary.hidden ? "Hidden from candidates" : "Not specified";
}

export function AdminJobPreviewDialog({
  job,
  onOpenChange,
}: AdminJobPreviewDialogProps) {
  const company =
    job && typeof job.companyId !== "string" ? job.companyId : null;
  const creator =
    job && typeof job.createdBy !== "string" ? job.createdBy : null;

  return (
    <Dialog open={Boolean(job)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        {job && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={job.status} />
                <StatusBadge status={job.moderationStatus ?? "ACTIVE"} />
                {company?.verifyStatus && (
                  <StatusBadge status={company.verifyStatus} />
                )}
              </div>
              <DialogTitle className="pt-1 text-xl">{job.title}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3.5" />
                  {company?.name ?? "Unknown company"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {job.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5" />
                  Deadline: {formatDate(job.deadline)}
                </span>
              </DialogDescription>
            </DialogHeader>

            {job.moderationStatus === "HIDDEN" && (
              <Alert variant="destructive">
                <ShieldAlert className="size-4" />
                <AlertTitle>Hidden via Admin Moderation</AlertTitle>
                <AlertDescription>
                  {job.moderationReason || "No moderation reason provided."}
                </AlertDescription>
              </Alert>
            )}

            <div className="grid gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm sm:grid-cols-2">
              <div>
                <div className="text-xs text-muted-foreground">
                  Type &amp; Work Mode
                </div>
                <div className="font-medium text-foreground">
                  {JOB_TYPE_LABELS[job.type] ?? job.type} •{" "}
                  {WORK_MODE_LABELS[job.workMode] ?? job.workMode}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">
                  Experience &amp; Openings
                </div>
                <div className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Users className="size-3.5 text-muted-foreground" />
                  {job.experienceLevel} • {job.openings}{" "}
                  {job.openings === 1 ? "opening" : "openings"}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Salary</div>
                <div className="font-medium text-foreground">
                  {formatSalary(job)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">
                  Posted By &amp; Views
                </div>
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <span className="truncate">
                    {creator?.name || creator?.email || "Employer"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Eye className="size-3.5" />
                    {job.viewCount ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {job.skills.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">
                  Required Skills
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {job.skills.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-muted-foreground">
                Job Description
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {job.description}
              </p>
            </div>

            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Close
              </DialogClose>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
