"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { AlertCircle, FileText, Loader2, Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import {
  type ApplyJobFormValues,
  applyJobSchema,
  MAX_COVER_LETTER_LENGTH,
} from "@/features/applications/application.validation";
import { useApplyToJobMutation } from "@/features/applications/applicationApi";
import { useGetMyCandidateProfileQuery } from "@/features/candidate/candidateApi";
import { getApiErrorMessage } from "@/lib/apiClient";

interface ApplyJobDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: string;
  jobTitle: string;
  companyName?: string;
  onApplied?: () => void;
}

interface ApplyJobFormBodyProps {
  jobId: string;
  hasResume: boolean;
  onClose: () => void;
  onApplied?: () => void;
}

function ApplyJobFormBody({
  jobId,
  hasResume,
  onClose,
  onApplied,
}: ApplyJobFormBodyProps) {
  const [applyToJob, { isLoading: isSubmitting }] = useApplyToJobMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ApplyJobFormValues>({
    resolver: zodResolver(applyJobSchema),
    defaultValues: {
      coverLetter: "",
    },
  });

  const coverLetterValue = useWatch({
    control: form.control,
    name: "coverLetter",
  });

  const onSubmit = async (values: ApplyJobFormValues) => {
    if (!hasResume) return;
    setSubmitError(null);

    try {
      const res = await applyToJob({
        jobId,
        coverLetter: values.coverLetter,
      }).unwrap();
      toast.success(res.message || "Application submitted successfully.");
      onApplied?.();
      onClose();
    } catch (err) {
      const statusCode = (err as FetchBaseQueryError | undefined)?.status;
      if (statusCode === 409) {
        const duplicateMessage =
          "You have already applied to this job. Check your applications list for status updates.";
        setSubmitError(duplicateMessage);
        toast.error(duplicateMessage);
        onApplied?.();
        return;
      }

      const message = getApiErrorMessage(err, "Failed to submit application.");
      setSubmitError(message);
      toast.error(message);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      {!hasResume && (
        <Alert variant="destructive">
          <FileText className="size-4" />
          <AlertTitle>CV upload korun</AlertTitle>
          <AlertDescription className="mt-1 space-y-3">
            <p>
              Apply korar age apnar PDF CV upload korte hobe. Prottek
              application er sathe apnar CV snapshot attach hoy.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/candidate/profile" />}
            >
              <Upload className="size-3.5" />
              Go to Profile &amp; Upload CV
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {submitError && <AuthAlert variant="error" message={submitError} />}

      <FieldGroup>
        <Controller
          name="coverLetter"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="coverLetter">
                  Cover Letter (Optional)
                </FieldLabel>
                <span className="text-xs text-muted-foreground">
                  {coverLetterValue?.length ?? 0} / {MAX_COVER_LETTER_LENGTH}
                </span>
              </div>
              <Textarea
                {...field}
                id="coverLetter"
                rows={5}
                placeholder="Write a short note explaining why you are a great fit for this role..."
                disabled={!hasResume || isSubmitting}
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>
                Your uploaded PDF CV will be attached automatically.
              </FieldDescription>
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
        <Button type="submit" disabled={!hasResume || isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {isSubmitting ? "Submitting..." : "Submit Application"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ApplyJobDialog({
  open,
  onOpenChange,
  jobId,
  jobTitle,
  companyName,
  onApplied,
}: ApplyJobDialogProps) {
  const {
    data: profileRes,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetMyCandidateProfileQuery(undefined, {
    skip: !open,
  });

  const hasResume = Boolean(profileRes?.data?.hasResume);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply for {jobTitle}</DialogTitle>
          <DialogDescription>
            {companyName
              ? `Submit your application to ${companyName}.`
              : "Submit your application for this opening."}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Could not verify your CV</AlertTitle>
            <AlertDescription className="mt-2 flex items-center justify-between gap-2">
              <span>
                {getApiErrorMessage(error, "Unable to load candidate profile.")}
              </span>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <ApplyJobFormBody
            key={`${jobId}-${hasResume ? "cv" : "nocv"}`}
            jobId={jobId}
            hasResume={hasResume}
            onClose={() => onOpenChange(false)}
            onApplied={onApplied}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
