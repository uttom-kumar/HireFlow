import { z } from "zod";
import { InterviewMode, InterviewStatus } from "./interview.interface";

export function isSafeHttpUrl(value?: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const futureDateSchema = z.coerce
  .date({ message: "Interview date and time must be valid." })
  .refine((date) => date > new Date(), {
    message: "Interview date and time must be in the future.",
  });

const linkSchema = z
  .string({ message: "Meeting link must be a string." })
  .trim()
  .max(500, { message: "Meeting link cannot exceed 500 characters." });

const locationSchema = z
  .string({ message: "Location must be a string." })
  .trim()
  .max(300, { message: "Location cannot exceed 300 characters." });

const noteSchema = z
  .string({ message: "Note must be a string." })
  .trim()
  .max(500, { message: "Note cannot exceed 500 characters." });

export const scheduleInterviewZodSchema = z
  .object({
    scheduledAt: futureDateSchema,
    mode: z.enum([InterviewMode.ONLINE, InterviewMode.ONSITE], {
      message: "Mode must be either ONLINE or ONSITE.",
    }),
    link: linkSchema.optional(),
    location: locationSchema.optional(),
    note: noteSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === InterviewMode.ONLINE) {
      if (!data.link || !isSafeHttpUrl(data.link)) {
        ctx.addIssue({
          code: "custom",
          path: ["link"],
          message:
            "A valid http:// or https:// meeting link is required for ONLINE interviews.",
        });
      }
    }

    if (data.mode === InterviewMode.ONSITE) {
      if (!data.location || data.location.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["location"],
          message: "Office location is required for ONSITE interviews.",
        });
      }
    }
  });

export const rescheduleInterviewZodSchema = z
  .object({
    scheduledAt: futureDateSchema.optional(),
    mode: z
      .enum([InterviewMode.ONLINE, InterviewMode.ONSITE], {
        message: "Mode must be either ONLINE or ONSITE.",
      })
      .optional(),
    link: linkSchema.optional(),
    location: locationSchema.optional(),
    note: noteSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.link !== undefined && data.link !== "" && !isSafeHttpUrl(data.link)) {
      ctx.addIssue({
        code: "custom",
        path: ["link"],
        message: "Meeting link must start with http:// or https://.",
      });
    }
  });

export const updateInterviewStatusZodSchema = z.object({
  status: z.enum([InterviewStatus.DONE, InterviewStatus.CANCELLED], {
    message: "Status must be either DONE or CANCELLED.",
  }),
  note: noteSchema.optional(),
});
