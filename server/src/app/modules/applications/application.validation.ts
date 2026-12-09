import { z } from "zod";
import { ApplicationStage } from "./application.interface";

export const applyJobZodSchema = z.object({
  coverLetter: z
    .string({ message: "Cover letter must be a string." })
    .trim()
    .max(1000, { message: "Cover letter cannot exceed 1000 characters." })
    .optional(),
});

export const updateApplicationStageZodSchema = z.object({
  stage: z.enum(
    Object.values(ApplicationStage) as [
      ApplicationStage,
      ...ApplicationStage[],
    ],
    { message: "Invalid application stage." }
  ),
  note: z
    .string({ message: "Note must be a string." })
    .trim()
    .max(500, { message: "Note cannot exceed 500 characters." })
    .optional(),
});

export const addApplicationNoteZodSchema = z.object({
  text: z
    .string({ message: "Note text must be a string." })
    .trim()
    .min(1, { message: "Note text cannot be empty." })
    .max(2000, { message: "Note text cannot exceed 2000 characters." }),
});
