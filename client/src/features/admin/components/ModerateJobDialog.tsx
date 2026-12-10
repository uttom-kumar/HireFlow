"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { Textarea } from "@/components/ui/textarea";
import type { AdminJobItem } from "@/types/admin.types";

const moderateJobSchema = z.object({
  moderationReason: z
    .string()
    .trim()
    .min(1, "Moderation reason is required")
    .max(500, "Moderation reason must be at most 500 characters"),
});

type ModerateJobFormValues = z.infer<typeof moderateJobSchema>;

interface ModerateJobDialogProps {
  job: AdminJobItem | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (jobId: string, moderationReason: string) => Promise<void>;
}

interface ModerateJobFormProps {
  job: AdminJobItem;
  isSubmitting: boolean;
  onConfirm: (jobId: string, moderationReason: string) => Promise<void>;
}

function ModerateJobForm({
  job,
  isSubmitting,
  onConfirm,
}: ModerateJobFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ModerateJobFormValues>({
    resolver: zodResolver(moderateJobSchema),
    defaultValues: {
      moderationReason: "",
    },
  });

  const handleFormSubmit = async (values: ModerateJobFormValues) => {
    await onConfirm(job._id, values.moderationReason);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <FieldGroup>
        <Field data-invalid={Boolean(errors.moderationReason)}>
          <FieldLabel htmlFor="moderationReason">Moderation Reason</FieldLabel>
          <Textarea
            id="moderationReason"
            rows={4}
            placeholder="Explain why this job posting is being hidden (e.g., spam, misleading salary, prohibited content)..."
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.moderationReason)}
            {...register("moderationReason")}
          />
          <FieldError errors={[errors.moderationReason]} />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose
          render={
            <Button type="button" variant="outline" disabled={isSubmitting} />
          }
        >
          Cancel
        </DialogClose>
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Hide Job
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ModerateJobDialog({
  job,
  isSubmitting,
  onOpenChange,
  onConfirm,
}: ModerateJobDialogProps) {
  return (
    <Dialog open={Boolean(job)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hide Job Posting</DialogTitle>
          <DialogDescription>
            {job
              ? `Hide "${job.title}" from public job listings and applications. The employer will see this reason.`
              : "Provide a reason for hiding this job posting."}
          </DialogDescription>
        </DialogHeader>

        {job && (
          <ModerateJobForm
            key={job._id}
            job={job}
            isSubmitting={isSubmitting}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
