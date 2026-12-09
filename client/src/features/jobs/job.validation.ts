import { z } from "zod";
import type { CreateJobRequest, JobType, WorkMode } from "@/types/job.types";

export const JOB_TYPE_OPTIONS: Array<{ value: JobType; label: string }> = [
  { value: "FULL_TIME", label: "Full Time" },
  { value: "PART_TIME", label: "Part Time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
];

export const WORK_MODE_OPTIONS: Array<{ value: WorkMode; label: string }> = [
  { value: "ONSITE", label: "Onsite" },
  { value: "REMOTE", label: "Remote" },
  { value: "HYBRID", label: "Hybrid" },
];

export const EXPERIENCE_LEVEL_OPTIONS = [
  "Entry Level",
  "Junior (1-2 years)",
  "Mid-Level (2-4 years)",
  "Senior (4+ years)",
  "Lead / Principal",
] as const;

export function parseSkillsInput(raw: string): string[] {
  const seen = new Set<string>();
  const skills: string[] = [];

  for (const part of raw.split(",")) {
    const normalized = part.trim().toLowerCase();
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      skills.push(normalized);
    }
  }

  return skills;
}

const optionalNonNegativeNumberString = (label: string) =>
  z
    .string()
    .trim()
    .refine(
      (value) => {
        if (!value) return true;
        const parsed = Number(value);
        return Number.isFinite(parsed) && parsed >= 0;
      },
      { message: `${label} must be a non-negative number.` }
    );

export const jobFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Job title must be at least 3 characters long.")
      .max(120, "Job title cannot exceed 120 characters."),
    description: z
      .string()
      .trim()
      .min(20, "Job description must be at least 20 characters long.")
      .max(10000, "Job description cannot exceed 10000 characters."),
    skillsInput: z
      .string()
      .trim()
      .refine((val) => parseSkillsInput(val).length >= 1, {
        message: "At least one skill is required (comma-separated).",
      })
      .refine((val) => parseSkillsInput(val).length <= 30, {
        message: "Cannot exceed 30 skills.",
      }),
    type: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"], {
      message: "Please select a job type.",
    }),
    workMode: z.enum(["ONSITE", "REMOTE", "HYBRID"], {
      message: "Please select a work mode.",
    }),
    location: z
      .string()
      .trim()
      .min(2, "Location must be at least 2 characters long.")
      .max(120, "Location cannot exceed 120 characters."),
    experienceLevel: z
      .string()
      .trim()
      .min(2, "Experience level is required.")
      .max(60, "Experience level cannot exceed 60 characters."),
    openings: z
      .string()
      .trim()
      .refine(
        (val) => {
          const parsed = Number(val);
          return Number.isInteger(parsed) && parsed >= 1;
        },
        { message: "Openings must be a whole number of at least 1." }
      ),
    deadline: z
      .string()
      .trim()
      .min(1, "Application deadline is required.")
      .refine(
        (val) => {
          const parsed = new Date(val);
          return !Number.isNaN(parsed.getTime()) && parsed > new Date();
        },
        { message: "Deadline must be a future date." }
      ),
    salaryMin: optionalNonNegativeNumberString("Minimum salary"),
    salaryMax: optionalNonNegativeNumberString("Maximum salary"),
    currency: z
      .string()
      .trim()
      .max(10, "Currency cannot exceed 10 characters."),
    salaryHidden: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const hasMin = values.salaryMin.trim().length > 0;
    const hasMax = values.salaryMax.trim().length > 0;

    if (hasMin && hasMax) {
      const minVal = Number(values.salaryMin);
      const maxVal = Number(values.salaryMax);
      if (Number.isFinite(minVal) && Number.isFinite(maxVal) && minVal > maxVal) {
        ctx.addIssue({
          code: "custom",
          path: ["salaryMin"],
          message: "Minimum salary cannot exceed maximum salary.",
        });
      }
    }
  });

export type JobFormValues = z.infer<typeof jobFormSchema>;

export function buildJobPayload(values: JobFormValues): CreateJobRequest {
  const minStr = values.salaryMin.trim();
  const maxStr = values.salaryMax.trim();
  const currencyStr = values.currency.trim() || "BDT";

  const hasSalaryInfo =
    minStr.length > 0 || maxStr.length > 0 || values.salaryHidden;

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    skills: parseSkillsInput(values.skillsInput),
    type: values.type,
    workMode: values.workMode,
    location: values.location.trim(),
    experienceLevel: values.experienceLevel.trim(),
    openings: Number(values.openings),
    deadline: values.deadline.trim(),
    ...(hasSalaryInfo
      ? {
          salary: {
            ...(minStr ? { min: Number(minStr) } : {}),
            ...(maxStr ? { max: Number(maxStr) } : {}),
            currency: currencyStr,
            hidden: values.salaryHidden,
          },
        }
      : {}),
  };
}
