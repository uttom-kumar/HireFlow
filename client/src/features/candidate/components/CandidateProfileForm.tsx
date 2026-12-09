"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, GraduationCap, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  type Control,
  Controller,
  useFieldArray,
  useForm,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import {
  buildCandidateProfilePayload,
  type CandidateProfileFormValues,
  candidateProfileSchema,
} from "@/features/candidate/candidate.validation";
import { useUpsertCandidateProfileMutation } from "@/features/candidate/candidateApi";
import { SkillsTagInput } from "@/features/candidate/components/SkillsTagInput";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { ICandidateProfile } from "@/types/candidate.types";

interface CandidateProfileFormProps {
  profile: ICandidateProfile;
}

function formatDateInput(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

interface ExperienceRowProps {
  index: number;
  control: Control<CandidateProfileFormValues>;
  setValue: UseFormSetValue<CandidateProfileFormValues>;
  disabled: boolean;
  onRemove: () => void;
}

function ExperienceRow({
  index,
  control,
  setValue,
  disabled,
  onRemove,
}: ExperienceRowProps) {
  const isCurrent = useWatch({
    control,
    name: `experience.${index}.current`,
  });

  return (
    <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">
          Experience #{index + 1}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={disabled}
          onClick={onRemove}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
          Remove
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ControlledInputField
          control={control}
          name={`experience.${index}.title`}
          label="Job Title"
          placeholder="e.g. Full-Stack Engineer"
          disabled={disabled}
        />
        <ControlledInputField
          control={control}
          name={`experience.${index}.company`}
          label="Company"
          placeholder="e.g. Acme Tech"
          disabled={disabled}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ControlledInputField
          control={control}
          name={`experience.${index}.from`}
          label="Start Date"
          type="date"
          disabled={disabled}
        />
        <ControlledInputField
          control={control}
          name={`experience.${index}.to`}
          label="End Date"
          type="date"
          disabled={disabled || Boolean(isCurrent)}
        />
      </div>

      <Controller
        name={`experience.${index}.current`}
        control={control}
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox
              id={`exp-current-${index}`}
              checked={field.value}
              disabled={disabled}
              onCheckedChange={(checked) => {
                const next = Boolean(checked);
                field.onChange(next);
                if (next) {
                  setValue(`experience.${index}.to`, "", {
                    shouldValidate: true,
                  });
                }
              }}
            />
            <label
              htmlFor={`exp-current-${index}`}
              className="text-sm text-foreground select-none"
            >
              I currently work here
            </label>
          </div>
        )}
      />

      <Controller
        name={`experience.${index}.description`}
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Description (Optional)</FieldLabel>
            <Textarea
              {...field}
              id={field.name}
              rows={3}
              placeholder="Key responsibilities and achievements..."
              disabled={disabled}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </div>
  );
}

export function CandidateProfileForm({ profile }: CandidateProfileFormProps) {
  const [upsertProfile, { isLoading: isSaving }] =
    useUpsertCandidateProfileMutation();
  const [apiError, setApiError] = useState<string | null>(null);

  const form = useForm<CandidateProfileFormValues>({
    resolver: zodResolver(candidateProfileSchema),
    defaultValues: {
      headline: profile.headline ?? "",
      summary: profile.summary ?? "",
      skills: profile.skills ?? [],
      experience: (profile.experience ?? []).map((item) => ({
        company: item.company ?? "",
        title: item.title ?? "",
        from: formatDateInput(item.from),
        to: formatDateInput(item.to),
        current: Boolean(item.current),
        description: item.description ?? "",
      })),
      education: (profile.education ?? []).map((item) => ({
        institute: item.institute ?? "",
        degree: item.degree ?? "",
        from: formatDateInput(item.from),
        to: formatDateInput(item.to),
      })),
      location: profile.location ?? "",
      expectedSalary:
        profile.expectedSalary !== null &&
        profile.expectedSalary !== undefined
          ? String(profile.expectedSalary)
          : "",
      links: {
        github: profile.links?.github ?? "",
        linkedin: profile.links?.linkedin ?? "",
        portfolio: profile.links?.portfolio ?? "",
      },
    },
  });

  const {
    fields: experienceFields,
    append: appendExperience,
    remove: removeExperience,
  } = useFieldArray({
    control: form.control,
    name: "experience",
  });

  const {
    fields: educationFields,
    append: appendEducation,
    remove: removeEducation,
  } = useFieldArray({
    control: form.control,
    name: "education",
  });

  const onSubmit = async (values: CandidateProfileFormValues) => {
    setApiError(null);
    const payload = buildCandidateProfilePayload(values);

    try {
      const res = await upsertProfile(payload).unwrap();
      toast.success(res.message || "Candidate profile saved successfully.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to save profile.");
      setApiError(message);
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Candidate Profile</CardTitle>
        <CardDescription>
          Keep your skills, work history, education, and links up to date so
          employers can evaluate your fit quickly.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {apiError && <AuthAlert variant="error" message={apiError} />}

            <ControlledInputField
              control={form.control}
              name="headline"
              label="Professional Headline"
              placeholder="e.g. Full-Stack TypeScript & Next.js Developer"
              disabled={isSaving}
            />

            <Controller
              name="summary"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Summary</FieldLabel>
                  <Textarea
                    {...field}
                    id={field.name}
                    rows={4}
                    placeholder="Briefly introduce your experience, strengths, and career goals (max 1000 characters)..."
                    disabled={isSaving}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <ControlledInputField
                control={form.control}
                name="location"
                label="Location"
                placeholder="e.g. Dhaka, Bangladesh"
                disabled={isSaving}
              />

              <ControlledInputField
                control={form.control}
                name="expectedSalary"
                label="Expected Monthly Salary (BDT)"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 60000"
                disabled={isSaving}
              />
            </div>

            <Controller
              name="skills"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Skills</FieldLabel>
                  <SkillsTagInput
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isSaving}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Separator />

            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Briefcase className="size-4 text-primary" />
                  <h3 className="text-base font-semibold text-foreground">
                    Experience
                  </h3>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSaving || experienceFields.length >= 20}
                  onClick={() =>
                    appendExperience({
                      company: "",
                      title: "",
                      from: "",
                      to: "",
                      current: false,
                      description: "",
                    })
                  }
                >
                  <Plus className="size-4" />
                  Add Experience
                </Button>
              </div>

              {experienceFields.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  No work experience added yet. Click &quot;Add Experience&quot;
                  to include past or current roles.
                </p>
              ) : (
                <div className="space-y-4">
                  {experienceFields.map((fieldItem, index) => (
                    <ExperienceRow
                      key={fieldItem.id}
                      index={index}
                      control={form.control}
                      setValue={form.setValue}
                      disabled={isSaving}
                      onRemove={() => removeExperience(index)}
                    />
                  ))}
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="size-4 text-primary" />
                  <h3 className="text-base font-semibold text-foreground">
                    Education
                  </h3>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSaving || educationFields.length >= 15}
                  onClick={() =>
                    appendEducation({
                      institute: "",
                      degree: "",
                      from: "",
                      to: "",
                    })
                  }
                >
                  <Plus className="size-4" />
                  Add Education
                </Button>
              </div>

              {educationFields.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  No education entries added yet. Click &quot;Add Education&quot;
                  to list your degree or certification.
                </p>
              ) : (
                <div className="space-y-4">
                  {educationFields.map((fieldItem, index) => (
                    <div
                      key={fieldItem.id}
                      className="space-y-4 rounded-xl border border-border bg-muted/20 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">
                          Education #{index + 1}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          disabled={isSaving}
                          onClick={() => removeEducation(index)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                          Remove
                        </Button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <ControlledInputField
                          control={form.control}
                          name={`education.${index}.institute`}
                          label="Institute"
                          placeholder="e.g. Dhaka University"
                          disabled={isSaving}
                        />
                        <ControlledInputField
                          control={form.control}
                          name={`education.${index}.degree`}
                          label="Degree"
                          placeholder="e.g. B.Sc. in CSE"
                          disabled={isSaving}
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <ControlledInputField
                          control={form.control}
                          name={`education.${index}.from`}
                          label="Start Date"
                          type="date"
                          disabled={isSaving}
                        />
                        <ControlledInputField
                          control={form.control}
                          name={`education.${index}.to`}
                          label="End Date (Optional)"
                          type="date"
                          disabled={isSaving}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Links
                </h3>
                <p className="text-xs text-muted-foreground">
                  Only http:// or https:// URLs are allowed.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <ControlledInputField
                  control={form.control}
                  name="links.github"
                  label="GitHub"
                  placeholder="https://github.com/username"
                  disabled={isSaving}
                />
                <ControlledInputField
                  control={form.control}
                  name="links.linkedin"
                  label="LinkedIn"
                  placeholder="https://linkedin.com/in/username"
                  disabled={isSaving}
                />
                <ControlledInputField
                  control={form.control}
                  name="links.portfolio"
                  label="Portfolio"
                  placeholder="https://yoursite.com"
                  disabled={isSaving}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" size="lg" disabled={isSaving}>
                {isSaving && <Spinner />}
                {isSaving ? "Saving Profile..." : "Save Profile"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
