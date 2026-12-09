import { z } from "zod";
import type { ApplicationStage } from "@/types/application.types";

export const MAX_COVER_LETTER_LENGTH = 1000;
export const MAX_STAGE_NOTE_LENGTH = 500;
export const MAX_RECRUITER_NOTE_LENGTH = 2000;

export const ALLOWED_NEXT_STAGES: Record<ApplicationStage, ApplicationStage[]> =
  {
    APPLIED: ["SCREENING", "REJECTED"],
    SCREENING: ["INTERVIEW", "REJECTED"],
    INTERVIEW: ["OFFER", "REJECTED"],
    OFFER: ["HIRED", "REJECTED"],
    HIRED: [],
    REJECTED: [],
    WITHDRAWN: [],
  };

export const TERMINAL_APPLICATION_STAGES: ApplicationStage[] = [
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];

export const applyJobSchema = z.object({
  coverLetter: z
    .string()
    .trim()
    .max(
      MAX_COVER_LETTER_LENGTH,
      `Cover letter cannot exceed ${MAX_COVER_LETTER_LENGTH} characters.`
    ),
});

export const updateStageSchema = z.object({
  stage: z.enum(
    ["SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"],
    { message: "Please select a valid next stage." }
  ),
  note: z
    .string()
    .trim()
    .max(
      MAX_STAGE_NOTE_LENGTH,
      `Stage note cannot exceed ${MAX_STAGE_NOTE_LENGTH} characters.`
    ),
});

export const addNoteSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Note cannot be empty.")
    .max(
      MAX_RECRUITER_NOTE_LENGTH,
      `Note cannot exceed ${MAX_RECRUITER_NOTE_LENGTH} characters.`
    ),
});

export type ApplyJobFormValues = z.infer<typeof applyJobSchema>;
export type UpdateStageFormValues = z.infer<typeof updateStageSchema>;
export type AddNoteFormValues = z.infer<typeof addNoteSchema>;
