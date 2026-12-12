import { z } from "zod";

export const sendMessageZodSchema = z.object({
  text: z
    .string({ message: "Message text is required." })
    .trim()
    .min(1, { message: "Message cannot be empty." })
    .max(2000, { message: "Message cannot exceed 2000 characters." }),
});

export type SendMessageInput = z.infer<typeof sendMessageZodSchema>;
