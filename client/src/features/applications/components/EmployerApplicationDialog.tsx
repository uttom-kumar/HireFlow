"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Briefcase,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Sparkles,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  type AddNoteFormValues,
  addNoteSchema,
  ALLOWED_NEXT_STAGES,
  type UpdateStageFormValues,
  updateStageSchema,
} from "@/features/applications/application.validation";
import {
  useAddApplicationNoteMutation,
  useGetApplicationByIdQuery,
  useLazyGetApplicationResumeSignedUrlQuery,
  useUpdateApplicationStageMutation,
} from "@/features/applications/applicationApi";
import { ScheduleInterviewDialog } from "@/features/interviews/components/ScheduleInterviewDialog";
import {
  useGetApplicationInterviewsQuery,
  useUpdateInterviewStatusMutation,
} from "@/features/interviews/interviewApi";
import { ApplicationChatPanel } from "@/features/messages/components/ApplicationChatPanel";
import { getApiErrorMessage } from "@/lib/apiClient";
import { getSafeHttpUrl } from "@/lib/utils";
import type {
  ApplicationStage,
  IApplicationActor,
  IApplicationCandidateSummary,
} from "@/types/application.types";
import type { IInterview } from "@/types/interview.types";

interface EmployerApplicationDialogProps {
  applicationId: string | null;
  onOpenChange: (open: boolean) => void;
}

const STAGE_LABELS: Record<ApplicationStage, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

function getInitials(name?: string): string {
  if (!name) return "CN";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getCandidateInfo(
  candidateId: string | IApplicationCandidateSummary
): IApplicationCandidateSummary | null {
  return typeof candidateId === "string" ? null : candidateId;
}

function getActorName(by: string | IApplicationActor): string {
  if (typeof by === "string") return "Team member";
  return by.name || "Team member";
}

interface StageUpdateSectionProps {
  applicationId: string;
  currentStage: ApplicationStage;
  candidateName: string;
}

function StageUpdateSection({
  applicationId,
  currentStage,
  candidateName,
}: StageUpdateSectionProps) {
  const allowedNext = ALLOWED_NEXT_STAGES[currentStage] ?? [];
  const isTerminal = allowedNext.length === 0;

  const [updateStage, { isLoading: isUpdating }] =
    useUpdateApplicationStageMutation();
  const [confirmPayload, setConfirmPayload] =
    useState<UpdateStageFormValues | null>(null);

  const defaultNextStage = (allowedNext[0] ?? "SCREENING") as
    | "SCREENING"
    | "INTERVIEW"
    | "OFFER"
    | "HIRED"
    | "REJECTED";

  const form = useForm<UpdateStageFormValues>({
    resolver: zodResolver(updateStageSchema),
    defaultValues: {
      stage: defaultNextStage,
      note: "",
    },
  });

  const handleStageSubmit = (values: UpdateStageFormValues) => {
    setConfirmPayload(values);
  };

  const handleConfirmUpdate = async () => {
    if (!confirmPayload) return;

    try {
      const res = await updateStage({
        id: applicationId,
        stage: confirmPayload.stage,
        note: confirmPayload.note,
      }).unwrap();
      toast.success(
        res.message ||
          `Stage updated to ${STAGE_LABELS[confirmPayload.stage]}.`
      );
      setConfirmPayload(null);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to update application stage.")
      );
    }
  };

  if (isTerminal) {
    return (
      <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Hiring Stage
          </h3>
          <StatusBadge status={currentStage} />
        </div>
        <p className="text-xs text-muted-foreground">
          Stage cannot be changed because this application is already{" "}
          {STAGE_LABELS[currentStage].toLowerCase()}.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          Move Application Stage
        </h3>
        <StatusBadge status={currentStage} />
      </div>

      <form
        onSubmit={form.handleSubmit(handleStageSubmit)}
        className="space-y-3"
      >
        <FieldGroup>
          <Controller
            name="stage"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="next-stage-select">Next Stage</FieldLabel>
                <Select
                  value={field.value}
                  onValueChange={(val) => {
                    if (val) field.onChange(val);
                  }}
                  disabled={isUpdating}
                >
                  <SelectTrigger id="next-stage-select" className="w-full">
                    <SelectValue>
                      {STAGE_LABELS[field.value] ?? field.value}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {allowedNext.map((stage) => (
                      <SelectItem key={stage} value={stage}>
                        {STAGE_LABELS[stage]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="note"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="stage-note">
                  Stage Note (Optional)
                </FieldLabel>
                <Textarea
                  {...field}
                  id="stage-note"
                  rows={2}
                  placeholder="Optional note added to stage history..."
                  disabled={isUpdating}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>

        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={isUpdating}>
            {isUpdating && <Loader2 className="size-4 animate-spin" />}
            Update Stage
          </Button>
        </div>
      </form>

      <AlertDialog
        open={Boolean(confirmPayload)}
        onOpenChange={(open) => {
          if (!open) setConfirmPayload(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmPayload?.stage === "REJECTED"
                ? "Reject Candidate Application"
                : "Confirm Stage Change"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmPayload?.stage === "REJECTED"
                ? `Reject "${candidateName}"? Rejected applications cannot be moved back to an active stage.`
                : confirmPayload
                  ? `Move "${candidateName}" from ${STAGE_LABELS[currentStage]} to ${STAGE_LABELS[confirmPayload.stage]}?`
                  : "Confirm stage change."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={
                confirmPayload?.stage === "REJECTED" ? "destructive" : "default"
              }
              disabled={isUpdating}
              onClick={handleConfirmUpdate}
            >
              {isUpdating && <Loader2 className="size-4 animate-spin" />}
              {confirmPayload?.stage === "REJECTED"
                ? "Confirm Reject"
                : "Confirm Update"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function EmployerApplicationDialog({
  applicationId,
  onOpenChange,
}: EmployerApplicationDialogProps) {
  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetApplicationByIdQuery(applicationId ?? "", {
    skip: !applicationId,
  });

  const [fetchResumeUrl, { isFetching: isOpeningCv }] =
    useLazyGetApplicationResumeSignedUrlQuery();
  const [addNote, { isLoading: isAddingNote }] = useAddApplicationNoteMutation();
  const {
    data: interviewsRes,
    isLoading: isInterviewsLoading,
  } = useGetApplicationInterviewsQuery(applicationId ?? "", {
    skip: !applicationId,
  });
  const [updateInterviewStatus, { isLoading: isUpdatingInterview }] =
    useUpdateInterviewStatusMutation();

  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<IInterview | null>(
    null
  );
  const [statusConfirmTarget, setStatusConfirmTarget] = useState<{
    interview: IInterview;
    status: "DONE" | "CANCELLED";
  } | null>(null);

  const noteForm = useForm<AddNoteFormValues>({
    resolver: zodResolver(addNoteSchema),
    defaultValues: { text: "" },
  });

  const application = response?.data;
  const candidate = application ? getCandidateInfo(application.candidateId) : null;
  const profile = application?.candidateProfile;
  const interviews = interviewsRes?.data ?? [];
  const hasScheduledInterview = interviews.some(
    (item) => item.status === "SCHEDULED"
  );

  const handleConfirmInterviewStatus = async () => {
    if (!application || !statusConfirmTarget) return;
    try {
      const res = await updateInterviewStatus({
        id: statusConfirmTarget.interview._id,
        applicationId: application._id,
        status: statusConfirmTarget.status,
      }).unwrap();
      toast.success(
        res.message ||
          `Interview marked as ${statusConfirmTarget.status.toLowerCase()}.`
      );
      setStatusConfirmTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update interview status."));
    }
  };

  const handleViewCv = async () => {
    if (!application) return;
    try {
      const res = await fetchResumeUrl(application._id, false).unwrap();
      const safeUrl = getSafeHttpUrl(res.data?.url);
      if (!safeUrl) {
        throw new Error("Invalid resume URL.");
      }
      window.open(safeUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Unable to open candidate CV right now.")
      );
    }
  };

  const handleAddNote = async (values: AddNoteFormValues) => {
    if (!application) return;
    try {
      const res = await addNote({
        id: application._id,
        text: values.text,
      }).unwrap();
      toast.success(res.message || "Note added.");
      noteForm.reset();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to add recruiter note."));
    }
  };

  const githubUrl = getSafeHttpUrl(profile?.links?.github);
  const linkedinUrl = getSafeHttpUrl(profile?.links?.linkedin);
  const portfolioUrl = getSafeHttpUrl(profile?.links?.portfolio);

  return (
    <Dialog open={Boolean(applicationId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {candidate?.name ?? "Applicant Review"}
          </DialogTitle>
          <DialogDescription>
            {candidate?.email
              ? `${candidate.email} — Profile, CV snapshot, stage controls, and notes`
              : "Review candidate profile, CV, and manage hiring stage."}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4 py-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : isError || !application ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Unable to load application</AlertTitle>
            <AlertDescription className="mt-2 flex items-center justify-between gap-2">
              <span>
                {getApiErrorMessage(error, "Could not fetch application details.")}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="size-11 border border-border">
                  <AvatarImage src={candidate?.avatar} alt={candidate?.name} />
                  <AvatarFallback>
                    {getInitials(candidate?.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {candidate?.name ?? "Candidate"}
                    </span>
                    <StatusBadge status={application.stage} />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Applied {formatDateTime(application.createdAt)}
                  </div>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                disabled={isOpeningCv}
                onClick={handleViewCv}
              >
                {isOpeningCv ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileText className="size-4" />
                )}
                <span>{isOpeningCv ? "Opening CV..." : "View CV"}</span>
              </Button>
            </div>

            {(typeof application.matchScore === "number" ||
              application.matchDetails) && (
              <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">
                      {typeof application.matchScore === "number"
                        ? `Match Snapshot: ${application.matchScore}%`
                        : "Match Snapshot: Unavailable"}
                    </span>
                  </div>
                  <Badge variant="outline">Suggestion only</Badge>
                </div>

                {application.matchDetails && (
                  <div className="space-y-2 text-xs text-muted-foreground">
                    {typeof application.matchDetails.skillScore === "number" &&
                      typeof application.matchDetails.experienceScore ===
                        "number" && (
                        <p>
                          Skills ({application.matchDetails.skillScore}/75) ·
                          Experience (
                          {application.matchDetails.experienceScore}/25 ·{" "}
                          {application.matchDetails.candidateYears} yrs vs{" "}
                          {application.matchDetails.requiredLevel})
                        </p>
                      )}

                    {application.matchDetails.matchedSkills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-foreground">
                          Matched:
                        </span>
                        {application.matchDetails.matchedSkills.map((skill) => (
                          <Badge
                            key={skill}
                            className="bg-success text-success-foreground"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {application.matchDetails.missingSkills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-foreground">
                          Missing:
                        </span>
                        {application.matchDetails.missingSkills.map((skill) => (
                          <Badge key={skill} variant="outline">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">
                Candidate Profile
              </h3>

              {!profile ? (
                <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                  Candidate has not added additional profile details yet. Use
                  View CV above to review their resume PDF.
                </p>
              ) : (
                <div className="space-y-4 rounded-xl border border-border p-4 text-sm">
                  {profile.headline && (
                    <p className="font-medium text-foreground">
                      {profile.headline}
                    </p>
                  )}

                  {profile.summary && (
                    <p className="whitespace-pre-line text-muted-foreground">
                      {profile.summary}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                    {profile.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" />
                        {profile.location}
                      </span>
                    )}
                    {typeof profile.expectedSalary === "number" && (
                      <span className="inline-flex items-center gap-1">
                        <Wallet className="size-3.5" />
                        Expected: {profile.expectedSalary.toLocaleString()} BDT
                      </span>
                    )}
                  </div>

                  {(githubUrl || linkedinUrl || portfolioUrl) && (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {githubUrl && (
                        <a
                          href={githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          GitHub <ExternalLink className="size-3" />
                        </a>
                      )}
                      {linkedinUrl && (
                        <a
                          href={linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          LinkedIn <ExternalLink className="size-3" />
                        </a>
                      )}
                      {portfolioUrl && (
                        <a
                          href={portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          Portfolio <ExternalLink className="size-3" />
                        </a>
                      )}
                    </div>
                  )}

                  {profile.skills && profile.skills.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-muted-foreground">
                        Skills
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.skills.map((skill) => (
                          <Badge
                            key={skill}
                            variant="secondary"
                            className="font-normal"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {profile.experience && profile.experience.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Briefcase className="size-3.5" />
                        Experience
                      </div>
                      <div className="space-y-2">
                        {profile.experience.map((exp, idx) => (
                          <div
                            key={`${exp.company}-${exp.title}-${idx}`}
                            className="rounded-lg bg-muted/30 p-2.5 text-xs"
                          >
                            <div className="font-medium text-foreground">
                              {exp.title} — {exp.company}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-muted-foreground">
                              <Calendar className="size-3" />
                              {formatDate(exp.from)} –{" "}
                              {exp.current ? "Present" : formatDate(exp.to)}
                            </div>
                            {exp.description && (
                              <p className="mt-1 whitespace-pre-line text-muted-foreground">
                                {exp.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {profile.education && profile.education.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <GraduationCap className="size-3.5" />
                        Education
                      </div>
                      <div className="space-y-2">
                        {profile.education.map((edu, idx) => (
                          <div
                            key={`${edu.institute}-${edu.degree}-${idx}`}
                            className="rounded-lg bg-muted/30 p-2.5 text-xs"
                          >
                            <div className="font-medium text-foreground">
                              {edu.degree} — {edu.institute}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-muted-foreground">
                              <Calendar className="size-3" />
                              {formatDate(edu.from)} –{" "}
                              {edu.to ? formatDate(edu.to) : "Present"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {application.coverLetter && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">
                  Cover Letter
                </h3>
                <p className="rounded-lg border border-border bg-muted/20 p-3 text-sm whitespace-pre-line text-foreground/90">
                  {application.coverLetter}
                </p>
              </div>
            )}

            <StageUpdateSection
              key={`${application._id}-${application.stage}`}
              applicationId={application._id}
              currentStage={application.stage}
              candidateName={candidate?.name ?? "Candidate"}
            />

            <Separator />

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <CalendarPlus className="size-4 text-primary" />
                    Interviews
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {application.stage === "INTERVIEW"
                      ? "Schedule, reschedule, or complete candidate interviews."
                      : "Move application to INTERVIEW stage to schedule an interview."}
                  </p>
                </div>

                {application.stage === "INTERVIEW" && !hasScheduledInterview && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setRescheduleTarget(null);
                      setScheduleDialogOpen(true);
                    }}
                  >
                    <CalendarPlus className="size-3.5" />
                    Schedule Interview
                  </Button>
                )}
              </div>

              {isInterviewsLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : interviews.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No interviews scheduled yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {interviews.map((interview) => {
                    const safeMeetingLink = getSafeHttpUrl(interview.link);
                    const isScheduled = interview.status === "SCHEDULED";

                    return (
                      <div
                        key={interview._id}
                        className="space-y-2 rounded-lg border border-border bg-muted/20 p-3 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={interview.status} />
                            <Badge variant="outline">
                              {interview.mode === "ONLINE" ? (
                                <Video className="mr-1 size-3" />
                              ) : (
                                <MapPin className="mr-1 size-3" />
                              )}
                              {interview.mode}
                            </Badge>
                          </div>
                          <span className="text-xs font-medium text-foreground">
                            {formatDateTime(interview.scheduledAt)}
                          </span>
                        </div>

                        {interview.mode === "ONLINE" && safeMeetingLink && (
                          <div>
                            <a
                              href={safeMeetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                              Join Meeting Link
                              <ExternalLink className="size-3" />
                            </a>
                          </div>
                        )}

                        {interview.mode === "ONSITE" && interview.location && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="size-3.5 shrink-0" />
                            <span>{interview.location}</span>
                          </div>
                        )}

                        {interview.note && (
                          <p className="text-xs text-muted-foreground">
                            {interview.note}
                          </p>
                        )}

                        {isScheduled && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {application.stage === "INTERVIEW" && (
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                disabled={isUpdatingInterview}
                                onClick={() => {
                                  setRescheduleTarget(interview);
                                  setScheduleDialogOpen(true);
                                }}
                              >
                                <Pencil className="size-3" />
                                Reschedule
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              disabled={isUpdatingInterview}
                              onClick={() =>
                                setStatusConfirmTarget({
                                  interview,
                                  status: "DONE",
                                })
                              }
                            >
                              <CheckCircle2 className="size-3" />
                              Mark Done
                            </Button>
                            <Button
                              type="button"
                              size="xs"
                              variant="destructive"
                              disabled={isUpdatingInterview}
                              onClick={() =>
                                setStatusConfirmTarget({
                                  interview,
                                  status: "CANCELLED",
                                })
                              }
                            >
                              <XCircle className="size-3" />
                              Cancel
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-3">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Clock className="size-4 text-primary" />
                Stage History
              </h3>
              <ol className="space-y-2.5 border-l-2 border-border pl-4">
                {application.history.map((entry, idx) => (
                  <li
                    key={`${entry.stage}-${entry.at}-${idx}`}
                    className="relative space-y-0.5"
                  >
                    <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-primary" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={entry.stage} />
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(entry.at)}
                      </span>
                    </div>
                    {entry.note && (
                      <p className="text-xs text-muted-foreground">
                        {entry.note}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </div>

            <Separator />

            <div className="space-y-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <MessageSquarePlus className="size-4 text-primary" />
                  Recruiter Notes (Private)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Only your company team can see these notes.
                </p>
              </div>

              {application.notes && application.notes.length > 0 ? (
                <div className="space-y-2">
                  {application.notes.map((note, idx) => (
                    <div
                      key={note._id ?? `${note.at}-${idx}`}
                      className="rounded-lg border border-border bg-muted/20 p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {getActorName(note.by)}
                        </span>
                        <span>{formatDateTime(note.at)}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-foreground/90">
                        {note.text}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No internal notes added yet.
                </p>
              )}

              <form
                onSubmit={noteForm.handleSubmit(handleAddNote)}
                className="space-y-2"
              >
                <Controller
                  name="text"
                  control={noteForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <Textarea
                        {...field}
                        rows={2}
                        placeholder="Add an internal recruiter note..."
                        disabled={isAddingNote}
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={isAddingNote}
                  >
                    {isAddingNote && <Loader2 className="size-4 animate-spin" />}
                    Add Note
                  </Button>
                </div>
              </form>
            </div>

            <Separator />

            <ApplicationChatPanel
              applicationId={application._id}
              isWithdrawn={application.stage === "WITHDRAWN"}
              heading="Chat with Candidate"
            />
          </div>
        )}
      </DialogContent>

      {application && (
        <ScheduleInterviewDialog
          open={scheduleDialogOpen}
          applicationId={application._id}
          candidateName={candidate?.name ?? "Candidate"}
          interviewToEdit={rescheduleTarget}
          onOpenChange={(open) => {
            setScheduleDialogOpen(open);
            if (!open) setRescheduleTarget(null);
          }}
        />
      )}

      <AlertDialog
        open={Boolean(statusConfirmTarget)}
        onOpenChange={(open) => {
          if (!open && !isUpdatingInterview) setStatusConfirmTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusConfirmTarget?.status === "CANCELLED"
                ? "Cancel Interview"
                : "Mark Interview Done"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusConfirmTarget?.status === "CANCELLED"
                ? `Cancel this scheduled interview with ${candidate?.name ?? "the candidate"}? They will receive a cancellation notification.`
                : `Mark this interview with ${candidate?.name ?? "the candidate"} as completed?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdatingInterview}>
              Back
            </AlertDialogCancel>
            <AlertDialogAction
              variant={
                statusConfirmTarget?.status === "CANCELLED"
                  ? "destructive"
                  : "default"
              }
              disabled={isUpdatingInterview}
              onClick={handleConfirmInterviewStatus}
            >
              {isUpdatingInterview && (
                <Loader2 className="size-4 animate-spin" />
              )}
              {statusConfirmTarget?.status === "CANCELLED"
                ? "Confirm Cancel"
                : "Confirm Done"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
