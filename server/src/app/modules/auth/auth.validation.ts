import { z } from "zod";

export const loginZodSchema = z.object({
  email: z
    .string({ message: "Email must be a string" })
    .trim()
    .email({ message: "Invalid email address" })
    .toLowerCase(),
  password: z
    .string({ message: "Password must be string" })
    .min(1, { message: "Password is required" }),
});

export const changePasswordZodSchema = z.object({
  oldPassword: z.string({ message: "Password must be string" }),
  // .min(8, { message: "Password must be at least 8 characters long." }),
  newPassword: z
    .string({ message: "Password must be string" })
    .min(8, { message: "Password must be at least 8 characters long." }),
});

export const sendOtpZodSchema = z.object({
  email: z
    .string({ message: "Email must be a string" })
    .trim()
    .email({ message: "Invalid email address" })
    .toLowerCase(),
});

export const otpVerifiedZodSchema = z.object({
  email: z
    .string({ message: "Email must be a string" })
    .trim()
    .email({ message: "Invalid email address" })
    .toLowerCase(),

  otp: z
    .number({ message: "OTP must be a number" })
    .int({ message: "OTP must be an integer" })
    .min(100000, { message: "OTP must be 6 digits" })
    .max(999999, { message: "OTP must be 6 digits" }),
});


export const PasswordChangeZodSchema = z.object({
  email: z
    .string({ message: "Email must be a string" })
    .trim()
    .email({ message: "Invalid email address" })
    .toLowerCase(),
  resetToken: z
    .string({ message: "Reset token must be a string" })
    .trim()
    .min(1, { message: "Reset token is required" }),
  newPassword: z
  .string({ message: "Password must be string" })
  .min(8, { message: "Password must be at least 8 characters long." }),
  confirmPassword: z
    .string({ message: "Password must be string" })
    // .min(8, { message: "Password must be at least 8 characters long." }),
});