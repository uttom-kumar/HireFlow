"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  type InterviewFormValues,
  interviewFormSchema,
} from "@/features/interviews/interview.validation";
import {
  useRescheduleInterviewMutation,
  useScheduleInterviewMutation,
} from "@/features/interviews/interviewApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { IInterview, InterviewMode } from "@/types/interview.types";

interface ScheduleInterviewDialogProps {
  open: boolean;
  applicationId: string;
  candidateName: string;
  interviewToEdit?: IInterview | null;
  onOpenChange: (open: boolean) => void;
}

function toLocalDateTimeInput(isoDate?: string): string {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function ScheduleInterviewForm({
  applicationId,
  interviewToEdit,
  onSuccess,
}: {
  applicationId: string;
  interviewToEdit?: IInterview | null;
  onSuccess: () => void;
}) {
  const isReschedule = Boolean(interviewToEdit);

  const [scheduleInterview, { isLoading: isScheduling }] =
    useScheduleInterviewMutation();
  const [rescheduleInterview, { isLoading: isRescheduling }] =
    useRescheduleInterviewMutation();
  const isSubmitting = isScheduling || isRescheduling;

  const form = useForm<InterviewFormValues>({
    resolver: zodResolver(interviewFormSchema),
    defaultValues: {
      scheduledAt: toLocalDateTimeInput(interviewToEdit?.scheduledAt),
      mode: interviewToEdit?.mode ?? "ONLINE",
      link: interviewToEdit?.link ?? "",
      location: interviewToEdit?.location ?? "",
      note: interviewToEdit?.note ?? "",
    },
  });

  const selectedMode = useWatch({
    control: form.control,
    name: "mode",
  });

  const handleSubmit = async (values: InterviewFormValues) => {
    const isoDate = new Date(values.scheduledAt).toISOString();
    try {
      if (isReschedule && interviewToEdit) {
        const res = await rescheduleInterview({
          id: interviewToEdit._id,
          applicationId,
          scheduledAt: isoDate,
          mode: values.mode,
          link: values.mode === "ONLINE" ? values.link : "",
          location: values.mode === "ONSITE" ? values.location : "",
          note: values.note,
        }).unwrap();
        toast.success(res.message || "Interview rescheduled successfully.");
      } else {
        const res = await scheduleInterview({
          applicationId,
          scheduledAt: isoDate,
          mode: values.mode,
          link: values.mode === "ONLINE" ? values.link : undefined,
          location: values.mode === "ONSITE" ? values.location : undefined,
          note: values.note || undefined,
        }).unwrap();
        toast.success(res.message || "Interview scheduled successfully.");
      }
      onSuccess();
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          isReschedule
            ? "Failed to reschedule interview."
            : "Failed to schedule interview."
        )
      );
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <FieldGroup>
        <Controller
          name="scheduledAt"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="interview-datetime">
                Date &amp; Time
              </FieldLabel>
              <Input
                {...field}
                id="interview-datetime"
                type="datetime-local"
                disabled={isSubmitting}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="mode"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Interview Mode</FieldLabel>
              <Select
                value={field.value}
                onValueChange={(value) => {
                  if (value === "ONLINE" || value === "ONSITE") {
                    field.onChange(value as InterviewMode);
                  }
                }}
                disabled={isSubmitting}
              >
                <SelectTrigger aria-invalid={fieldState.invalid}>
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ONLINE">Online (Video Call)</SelectItem>
                  <SelectItem value="ONSITE">Onsite (In-Office)</SelectItem>
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        {selectedMode === "ONLINE" ? (
          <Controller
            name="link"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="interview-link">Meeting Link</FieldLabel>
                <Input
                  {...field}
                  id="interview-link"
                  type="url"
                  placeholder="https://meet.google.com/..."
                  disabled={isSubmitting}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        ) : (
          <Controller
            name="location"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="interview-location">
                  Office Location
                </FieldLabel>
                <Input
                  {...field}
                  id="interview-location"
                  placeholder="Floor 5, House 12, Banani, Dhaka"
                  disabled={isSubmitting}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        )}

        <Controller
          name="note"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="interview-note">
                Candidate Instructions / Note (Optional)
              </FieldLabel>
              <Textarea
                {...field}
                id="interview-note"
                rows={3}
                placeholder="Share interview format, interviewer name, or items to bring..."
                disabled={isSubmitting}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>

      <DialogFooter>
        <DialogClose
          render={
            <Button type="button" variant="outline" disabled={isSubmitting} />
          }
        >
          Cancel
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <CalendarPlus className="size-4" />
          )}
          <span>
            {isSubmitting
              ? "Saving..."
              : isReschedule
                ? "Save Reschedule"
                : "Schedule Interview"}
          </span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ScheduleInterviewDialog({
  open,
  applicationId,
  candidateName,
  interviewToEdit,
  onOpenChange,
}: ScheduleInterviewDialogProps) {
  const isReschedule = Boolean(interviewToEdit);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isReschedule ? "Reschedule Interview" : "Schedule Interview"}
          </DialogTitle>
          <DialogDescription>
            {isReschedule
              ? `Update interview timing or details for ${candidateName}. The candidate will be notified.`
              : `Schedule an online or onsite interview with ${candidateName}.`}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <ScheduleInterviewForm
            key={interviewToEdit?._id ?? `new-${applicationId}`}
            applicationId={applicationId}
            interviewToEdit={interviewToEdit}
            onSuccess={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
