"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldDescription,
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
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import {
  buildJobPayload,
  EXPERIENCE_LEVEL_OPTIONS,
  JOB_TYPE_OPTIONS,
  jobFormSchema,
  type JobFormValues,
  WORK_MODE_OPTIONS,
} from "@/features/jobs/job.validation";
import {
  useCreateJobMutation,
  useUpdateJobMutation,
} from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { IJob } from "@/types/job.types";

interface JobFormProps {
  job?: IJob;
}

const JOB_TYPE_LABEL_MAP = Object.fromEntries(
  JOB_TYPE_OPTIONS.map((opt) => [opt.value, opt.label])
);

const WORK_MODE_LABEL_MAP = Object.fromEntries(
  WORK_MODE_OPTIONS.map((opt) => [opt.value, opt.label])
);

function formatDateInputValue(isoString?: string): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function JobForm({ job }: JobFormProps) {
  const router = useRouter();
  const isEditing = Boolean(job);

  const [createJob, { isLoading: isCreating }] = useCreateJobMutation();
  const [updateJob, { isLoading: isUpdating }] = useUpdateJobMutation();
  const [apiError, setApiError] = useState<string | null>(null);

  const isSubmitting = isCreating || isUpdating;

  const form = useForm<JobFormValues>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      title: job?.title ?? "",
      description: job?.description ?? "",
      skillsInput: job?.skills?.join(", ") ?? "",
      type: job?.type ?? "FULL_TIME",
      workMode: job?.workMode ?? "ONSITE",
      location: job?.location ?? "",
      experienceLevel: job?.experienceLevel ?? "Mid-Level (2-4 years)",
      openings: String(job?.openings ?? 1),
      deadline: formatDateInputValue(job?.deadline),
      salaryMin:
        job?.salary?.min !== undefined ? String(job.salary.min) : "",
      salaryMax:
        job?.salary?.max !== undefined ? String(job.salary.max) : "",
      currency: job?.salary?.currency ?? "BDT",
      salaryHidden: Boolean(job?.salary?.hidden),
    },
  });

  const onSubmit = async (values: JobFormValues) => {
    setApiError(null);
    const payload = buildJobPayload(values);

    try {
      if (isEditing && job) {
        const res = await updateJob({
          id: job._id,
          body: payload,
        }).unwrap();
        toast.success(res.message || "Job updated successfully.");
      } else {
        const res = await createJob(payload).unwrap();
        toast.success(res.message || "Job saved as draft.");
      }
      router.push("/employer/jobs");
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        isEditing ? "Failed to update job." : "Failed to create job."
      );
      setApiError(message);
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEditing ? "Edit Job Post" : "Create New Job"}</CardTitle>
        <CardDescription>
          {isEditing
            ? "Update role requirements, salary range, or application deadline."
            : "New jobs are saved as Draft first. You can publish once your company is approved."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {apiError && <AuthAlert variant="error" message={apiError} />}

            <ControlledInputField
              control={form.control}
              name="title"
              label="Job Title"
              placeholder="e.g. Senior Backend Engineer (Node.js)"
              disabled={isSubmitting}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="type"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="job-type">Employment Type</FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val);
                      }}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger id="job-type" className="w-full">
                        <SelectValue>
                          {JOB_TYPE_LABEL_MAP[field.value] ?? field.value}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {JOB_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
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
                name="workMode"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="job-work-mode">Work Mode</FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val);
                      }}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger id="job-work-mode" className="w-full">
                        <SelectValue>
                          {WORK_MODE_LABEL_MAP[field.value] ?? field.value}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {WORK_MODE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ControlledInputField
                control={form.control}
                name="location"
                label="Location"
                placeholder="e.g. Dhaka, Bangladesh"
                disabled={isSubmitting}
              />

              <Controller
                name="experienceLevel"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="job-experience">
                      Experience Level
                    </FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val);
                      }}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger id="job-experience" className="w-full">
                        <SelectValue>{field.value}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {EXPERIENCE_LEVEL_OPTIONS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ControlledInputField
                control={form.control}
                name="openings"
                label="Openings"
                type="number"
                inputMode="numeric"
                placeholder="1"
                disabled={isSubmitting}
              />

              <ControlledInputField
                control={form.control}
                name="deadline"
                label="Application Deadline"
                type="date"
                hint="Must be a future date"
                disabled={isSubmitting}
              />
            </div>

            <ControlledInputField
              control={form.control}
              name="skillsInput"
              label="Required Skills"
              placeholder="typescript, node.js, mongodb, next.js"
              hint="Separate multiple skills with commas (1 to 30 skills)"
              disabled={isSubmitting}
            />

            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Job Description</FieldLabel>
                  <Textarea
                    {...field}
                    id={field.name}
                    rows={6}
                    placeholder="Describe responsibilities, requirements, and benefits (minimum 20 characters)..."
                    disabled={isSubmitting}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  Compensation (Optional)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Specify a monthly or annual salary range, or hide it from
                  public listings.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <ControlledInputField
                  control={form.control}
                  name="salaryMin"
                  label="Minimum Salary"
                  type="number"
                  inputMode="numeric"
                  placeholder="50000"
                  disabled={isSubmitting}
                />

                <ControlledInputField
                  control={form.control}
                  name="salaryMax"
                  label="Maximum Salary"
                  type="number"
                  inputMode="numeric"
                  placeholder="90000"
                  disabled={isSubmitting}
                />

                <ControlledInputField
                  control={form.control}
                  name="currency"
                  label="Currency"
                  placeholder="BDT"
                  maxLength={10}
                  disabled={isSubmitting}
                />
              </div>

              <Controller
                name="salaryHidden"
                control={form.control}
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="salary-hidden-switch">
                        Hide salary from candidates
                      </FieldLabel>
                      <FieldDescription>
                        Salary range stays private to your hiring team.
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id="salary-hidden-switch"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked)}
                      disabled={isSubmitting}
                    />
                  </Field>
                )}
              />
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                nativeButton={false}
                render={<Link href="/employer/jobs" />}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner />}
                {isSubmitting
                  ? isEditing
                    ? "Saving changes..."
                    : "Creating draft..."
                  : isEditing
                    ? "Save Changes"
                    : "Save as Draft"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
