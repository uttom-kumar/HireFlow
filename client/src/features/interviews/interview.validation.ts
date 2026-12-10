import { z } from "zod";
import { getSafeHttpUrl } from "@/lib/utils";

export const interviewFormSchema = z
  .object({
    scheduledAt: z
      .string()
      .trim()
      .min(1, "Interview date and time is required.")
      .refine(
        (val) => {
          const parsed = new Date(val);
          return !Number.isNaN(parsed.getTime()) && parsed > new Date();
        },
        { message: "Interview date and time must be in the future." }
      ),
    mode: z.enum(["ONLINE", "ONSITE"], {
      message: "Select interview mode.",
    }),
    link: z
      .string()
      .trim()
      .max(500, "Meeting link cannot exceed 500 characters."),
    location: z
      .string()
      .trim()
      .max(300, "Location cannot exceed 300 characters."),
    note: z.string().trim().max(500, "Note cannot exceed 500 characters."),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "ONLINE") {
      if (!data.link || !getSafeHttpUrl(data.link)) {
        ctx.addIssue({
          code: "custom",
          path: ["link"],
          message: "Please enter a valid http:// or https:// meeting link.",
        });
      }
    }

    if (data.mode === "ONSITE") {
      if (!data.location || data.location.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["location"],
          message: "Office location is required for onsite interviews.",
        });
      }
    }
  });

export type InterviewFormValues = z.infer<typeof interviewFormSchema>;
