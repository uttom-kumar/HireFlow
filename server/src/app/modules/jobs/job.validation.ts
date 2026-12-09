import { z } from "zod";
import { JobStatus, JobType, WorkMode } from "./job.interface";

const salarySchema = z
  .object({
    min: z
      .number({ message: "Minimum salary must be a number." })
      .min(0, { message: "Minimum salary cannot be negative." })
      .optional(),
    max: z
      .number({ message: "Maximum salary must be a number." })
      .min(0, { message: "Maximum salary cannot be negative." })
      .optional(),
    currency: z
      .string({ message: "Currency must be a string." })
      .trim()
      .min(1)
      .max(10)
      .optional(),
    hidden: z.boolean().optional(),
  })
  .refine(
    (salary) =>
      salary.min === undefined ||
      salary.max === undefined ||
      salary.min <= salary.max,
    {
      message: "Minimum salary cannot exceed maximum salary.",
      path: ["min"],
    }
  );

const deadlineSchema = z.coerce
  .date({ message: "Deadline must be a valid date." })
  .refine((date) => date > new Date(), {
    message: "Deadline must be in the future.",
  });

const baseJobFields = {
  title: z
    .string({ message: "Job title must be a string." })
    .trim()
    .min(3, { message: "Job title must be at least 3 characters long." })
    .max(120, { message: "Job title cannot exceed 120 characters." }),
  description: z
    .string({ message: "Job description must be a string." })
    .trim()
    .min(20, { message: "Job description must be at least 20 characters long." })
    .max(10000, { message: "Job description cannot exceed 10000 characters." }),
  skills: z
    .array(z.string().trim().min(1))
    .min(1, { message: "At least one skill is required." })
    .max(30, { message: "Cannot exceed 30 skills." })
    .transform((skills) =>
      skills.map((skill) => skill.trim().toLowerCase()).filter(Boolean)
    ),
  type: z.enum(Object.values(JobType) as [JobType, ...JobType[]], {
    message: "Invalid job type.",
  }),
  workMode: z.enum(Object.values(WorkMode) as [WorkMode, ...WorkMode[]], {
    message: "Invalid work mode.",
  }),
  location: z
    .string({ message: "Location must be a string." })
    .trim()
    .min(2, { message: "Location must be at least 2 characters long." })
    .max(120, { message: "Location cannot exceed 120 characters." }),
  salary: salarySchema.optional(),
  experienceLevel: z
    .string({ message: "Experience level must be a string." })
    .trim()
    .min(2, { message: "Experience level is required." })
    .max(60, { message: "Experience level cannot exceed 60 characters." }),
  openings: z
    .number({ message: "Openings must be a number." })
    .int({ message: "Openings must be an integer." })
    .min(1, { message: "Openings must be at least 1." })
    .default(1),
  deadline: deadlineSchema,
};

export const createJobZodSchema = z.object(baseJobFields);

export const updateJobZodSchema = z.object({
  title: baseJobFields.title.optional(),
  description: baseJobFields.description.optional(),
  skills: baseJobFields.skills.optional(),
  type: baseJobFields.type.optional(),
  workMode: baseJobFields.workMode.optional(),
  location: baseJobFields.location.optional(),
  salary: salarySchema.optional(),
  experienceLevel: baseJobFields.experienceLevel.optional(),
  openings: baseJobFields.openings.optional(),
  deadline: deadlineSchema.optional(),
});

export const updateJobStatusZodSchema = z.object({
  status: z.enum([JobStatus.PUBLISHED, JobStatus.CLOSED], {
    message: "Status must be either PUBLISHED or CLOSED.",
  }),
});
