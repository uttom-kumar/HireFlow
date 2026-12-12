import { z } from "zod";

const pushEndpointSchema = z
  .string({ message: "Push endpoint is required." })
  .trim()
  .url({ message: "Push endpoint must be a valid URL." })
  .refine((value) => value.startsWith("https://"), {
    message: "Push endpoint must use HTTPS.",
  })
  .max(2048, { message: "Push endpoint is too long." });

export const pushSubscribeZodSchema = z.object({
  endpoint: pushEndpointSchema,
  keys: z.object(
    {
      p256dh: z
        .string({ message: "p256dh key is required." })
        .trim()
        .min(1, { message: "p256dh key cannot be empty." })
        .max(512, { message: "p256dh key is too long." }),
      auth: z
        .string({ message: "auth key is required." })
        .trim()
        .min(1, { message: "auth key cannot be empty." })
        .max(512, { message: "auth key is too long." }),
    },
    { message: "Push subscription keys are required." }
  ),
});

export const pushUnsubscribeZodSchema = z.object({
  endpoint: pushEndpointSchema,
});

export type PushSubscribeInput = z.infer<typeof pushSubscribeZodSchema>;
export type PushUnsubscribeInput = z.infer<typeof pushUnsubscribeZodSchema>;
