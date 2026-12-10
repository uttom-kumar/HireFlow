import { z } from "zod";
import { getSafeHttpUrl } from "@/lib/utils";
import type {
  ICandidateProfile,
  UpsertCandidateProfileRequest,
} from "@/types/candidate.types";

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
export const MAX_RAW_AVATAR_SIZE_BYTES = 10 * 1024 * 1024; // 10MB before crop
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(300, "URL cannot exceed 300 characters.")
  .refine(
    (value) => {
      if (!value) return true;
      return getSafeHttpUrl(value) !== null;
    },
    { message: "Please enter a valid http:// or https:// URL." }
  );

const experienceItemSchema = z
  .object({
    company: z
      .string()
      .trim()
      .min(1, "Company is required.")
      .max(100, "Company cannot exceed 100 characters."),
    title: z
      .string()
      .trim()
      .min(1, "Job title is required.")
      .max(100, "Job title cannot exceed 100 characters."),
    from: z.string().trim().min(1, "Start date is required."),
    to: z.string().trim(),
    current: z.boolean(),
    description: z
      .string()
      .trim()
      .max(1000, "Description cannot exceed 1000 characters."),
  })
  .superRefine((item, ctx) => {
    if (!item.current && !item.to) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "End date is required unless currently working here.",
      });
    }

    if (item.from && item.to) {
      const fromDate = new Date(item.from);
      const toDate = new Date(item.to);
      if (
        !Number.isNaN(fromDate.getTime()) &&
        !Number.isNaN(toDate.getTime()) &&
        fromDate > toDate
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["to"],
          message: "End date cannot be earlier than start date.",
        });
      }
    }
  });

const educationItemSchema = z
  .object({
    institute: z
      .string()
      .trim()
      .min(1, "Institute is required.")
      .max(120, "Institute cannot exceed 120 characters."),
    degree: z
      .string()
      .trim()
      .min(1, "Degree is required.")
      .max(120, "Degree cannot exceed 120 characters."),
    from: z.string().trim().min(1, "Start date is required."),
    to: z.string().trim(),
  })
  .superRefine((item, ctx) => {
    if (item.from && item.to) {
      const fromDate = new Date(item.from);
      const toDate = new Date(item.to);
      if (
        !Number.isNaN(fromDate.getTime()) &&
        !Number.isNaN(toDate.getTime()) &&
        fromDate > toDate
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["to"],
          message: "End date cannot be earlier than start date.",
        });
      }
    }
  });

export const candidateProfileSchema = z.object({
  headline: z
    .string()
    .trim()
    .max(150, "Headline cannot exceed 150 characters."),
  summary: z
    .string()
    .trim()
    .max(1000, "Summary cannot exceed 1000 characters."),
  skills: z
    .array(z.string().trim().min(1))
    .max(50, "Cannot exceed 50 skills."),
  experience: z
    .array(experienceItemSchema)
    .max(20, "Cannot exceed 20 experience entries."),
  education: z
    .array(educationItemSchema)
    .max(15, "Cannot exceed 15 education entries."),
  location: z
    .string()
    .trim()
    .max(120, "Location cannot exceed 120 characters."),
  expectedSalary: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const parsed = Number(val);
        return Number.isFinite(parsed) && parsed >= 0;
      },
      { message: "Expected salary must be a non-negative number." }
    ),
  links: z.object({
    github: optionalHttpUrlSchema,
    linkedin: optionalHttpUrlSchema,
    portfolio: optionalHttpUrlSchema,
  }),
});

export type CandidateProfileFormValues = z.infer<typeof candidateProfileSchema>;

export function normalizeSkills(skills: string[]): string[] {
  return Array.from(
    new Set(skills.map((s) => s.trim().toLowerCase()).filter(Boolean))
  );
}

export function buildCandidateProfilePayload(
  values: CandidateProfileFormValues
): UpsertCandidateProfileRequest {
  const salaryStr = values.expectedSalary.trim();

  return {
    headline: values.headline.trim(),
    summary: values.summary.trim(),
    skills: normalizeSkills(values.skills),
    experience: values.experience.map((item) => ({
      company: item.company.trim(),
      title: item.title.trim(),
      from: item.from,
      to: item.current ? null : item.to ? item.to : null,
      current: item.current,
      description: item.description.trim(),
    })),
    education: values.education.map((item) => ({
      institute: item.institute.trim(),
      degree: item.degree.trim(),
      from: item.from,
      to: item.to ? item.to : null,
    })),
    location: values.location.trim(),
    expectedSalary: salaryStr ? Number(salaryStr) : null,
    links: {
      github: values.links.github.trim(),
      linkedin: values.links.linkedin.trim(),
      portfolio: values.links.portfolio.trim(),
    },
  };
}

export function validateResumeFile(file: File): string | null {
  const isPdfType =
    file.type === "application/pdf" ||
    (file.type === "" && file.name.toLowerCase().endsWith(".pdf"));

  if (!isPdfType) {
    return "Only PDF files (.pdf) are allowed.";
  }

  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return "CV file size must be 5MB or smaller.";
  }

  return null;
}

export function validateAvatarSelection(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return "Only JPEG, JPG, PNG, and WEBP image files are allowed.";
  }

  if (file.size > MAX_RAW_AVATAR_SIZE_BYTES) {
    return "Selected image must be 10MB or smaller before cropping.";
  }

  return null;
}

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return "Only JPEG, JPG, PNG, and WEBP image files are allowed.";
  }

  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return "Profile image size must be 2MB or smaller.";
  }

  return null;
}

export interface ProfileCompletionItem {
  key: "skills" | "experience" | "education" | "cv";
  label: string;
  completed: boolean;
}

export interface ProfileCompletionSummary {
  percentage: number;
  completedCount: number;
  totalCount: number;
  items: ProfileCompletionItem[];
}

export function calculateProfileCompletion(
  profile?: ICandidateProfile | null
): ProfileCompletionSummary {
  const items: ProfileCompletionItem[] = [
    {
      key: "skills",
      label: "Skills",
      completed: Boolean(profile?.skills && profile.skills.length > 0),
    },
    {
      key: "experience",
      label: "Experience",
      completed: Boolean(profile?.experience && profile.experience.length > 0),
    },
    {
      key: "education",
      label: "Education",
      completed: Boolean(profile?.education && profile.education.length > 0),
    },
    {
      key: "cv",
      label: "CV (PDF)",
      completed: Boolean(profile?.hasResume),
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return {
    percentage,
    completedCount,
    totalCount,
    items,
  };
}
