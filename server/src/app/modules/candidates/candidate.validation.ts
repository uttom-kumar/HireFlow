import { z } from "zod";

const optionalUrlSchema = z
  .union([
    z.literal(""),
    z
      .string({ message: "URL must be a string." })
      .trim()
      .url({ message: "Invalid URL format." })
      .max(300, { message: "URL cannot exceed 300 characters." }),
  ])
  .optional();

const experienceItemSchema = z
  .object({
    company: z
      .string({ message: "Company must be a string." })
      .trim()
      .min(1, { message: "Company is required." })
      .max(100),
    title: z
      .string({ message: "Title must be a string." })
      .trim()
      .min(1, { message: "Job title is required." })
      .max(100),
    from: z.coerce.date({ message: "Start date must be a valid date." }),
    to: z.coerce
      .date({ message: "End date must be a valid date." })
      .nullable()
      .optional(),
    current: z.boolean().default(false),
    description: z
      .string({ message: "Description must be a string." })
      .trim()
      .max(1000, { message: "Description cannot exceed 1000 characters." })
      .optional(),
  })
  .superRefine((item, ctx) => {
    if (!item.current && !item.to) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "End date is required unless currently working here.",
      });
    }
    if (item.to && item.from > item.to) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "End date cannot be earlier than start date.",
      });
    }
  });

const educationItemSchema = z
  .object({
    institute: z
      .string({ message: "Institute must be a string." })
      .trim()
      .min(1, { message: "Institute is required." })
      .max(120),
    degree: z
      .string({ message: "Degree must be a string." })
      .trim()
      .min(1, { message: "Degree is required." })
      .max(120),
    from: z.coerce.date({ message: "Start date must be a valid date." }),
    to: z.coerce
      .date({ message: "End date must be a valid date." })
      .nullable()
      .optional(),
  })
  .superRefine((item, ctx) => {
    if (item.to && item.from > item.to) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "End date cannot be earlier than start date.",
      });
    }
  });

export const upsertCandidateProfileZodSchema = z.object({
  headline: z
    .string({ message: "Headline must be a string." })
    .trim()
    .max(150, { message: "Headline cannot exceed 150 characters." })
    .optional(),
  summary: z
    .string({ message: "Summary must be a string." })
    .trim()
    .max(1000, { message: "Summary cannot exceed 1000 characters." })
    .optional(),
  skills: z
    .array(z.string().trim().min(1))
    .max(50, { message: "Cannot exceed 50 skills." })
    .transform((skills) =>
      Array.from(
        new Set(skills.map((skill) => skill.trim().toLowerCase()).filter(Boolean))
      )
    )
    .optional(),
  experience: z.array(experienceItemSchema).max(20).optional(),
  education: z.array(educationItemSchema).max(15).optional(),
  location: z
    .string({ message: "Location must be a string." })
    .trim()
    .max(120, { message: "Location cannot exceed 120 characters." })
    .optional(),
  expectedSalary: z
    .number({ message: "Expected salary must be a number." })
    .min(0, { message: "Expected salary cannot be negative." })
    .nullable()
    .optional(),
  links: z
    .object({
      github: optionalUrlSchema,
      linkedin: optionalUrlSchema,
      portfolio: optionalUrlSchema,
    })
    .optional(),
});
