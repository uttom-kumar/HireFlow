import { z } from "zod";

export const COMPANY_SIZE_OPTIONS = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "500+",
] as const;

export const ALLOWED_LOGO_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export const MAX_COMPANY_LOGO_BYTES = 2 * 1024 * 1024;

export const companySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters long.")
    .max(100, "Company name cannot exceed 100 characters."),
  website: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .url("Website must be a valid URL (e.g. https://company.com).")
        .max(200, "Website URL cannot exceed 200 characters."),
    ])
    .optional(),
  industry: z
    .string()
    .trim()
    .max(80, "Industry cannot exceed 80 characters.")
    .optional(),
  size: z
    .string()
    .trim()
    .max(40, "Company size cannot exceed 40 characters.")
    .optional(),
  location: z
    .string()
    .trim()
    .max(120, "Location cannot exceed 120 characters.")
    .optional(),
  about: z
    .string()
    .trim()
    .max(2000, "About cannot exceed 2000 characters.")
    .optional(),
});

export type CompanyFormValues = z.infer<typeof companySchema>;

export const validateCompanyLogoFile = (file: File): string | null => {
  if (
    !ALLOWED_LOGO_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_LOGO_MIME_TYPES)[number]
    )
  ) {
    return "Only JPEG, JPG, PNG, and WEBP image files are allowed.";
  }

  if (file.size > MAX_COMPANY_LOGO_BYTES) {
    return "Logo size cannot exceed 2MB.";
  }

  return null;
};
