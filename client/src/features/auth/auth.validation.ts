import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters long.")
    .max(50, "Name cannot exceed 50 characters."),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters long.")
    .max(30, "Username cannot exceed 30 characters.")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain letters, numbers, and underscores."
    ),
  email: z
    .string()
    .trim()
    .email("Invalid email address.")
    .min(5, "Email must be at least 5 characters long.")
    .max(100, "Email cannot exceed 100 characters.")
    .toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long."),
  phone: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .regex(
          /^(?:\+880|0)1[3-9]\d{8}$/,
          "Phone must be valid for Bangladesh (+8801XXXXXXXXX or 01XXXXXXXXX)."
        ),
    ])
    .optional(),
  role: z.enum(["CANDIDATE", "EMPLOYER"], {
    message: "Please choose Candidate or Employer.",
  }),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email address.")
    .toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export const sendOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email address.")
    .toLowerCase(),
});

export const verifyOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email address.")
    .toLowerCase(),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit code."),
});

export const resetPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Invalid email address.")
      .toLowerCase(),
    resetToken: z.string().trim().min(1, "Reset token is required."),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters long."),
    confirmPassword: z
      .string()
      .min(8, "Confirm password must be at least 8 characters long."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
export type LoginFormValues = z.infer<typeof loginSchema>;
export type SendOtpFormValues = z.infer<typeof sendOtpSchema>;
export type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
