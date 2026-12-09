import { z } from "zod";
import { Role } from "./user.interface";

/**
 * Create User Validation Schema
 */
export const createUserZodSchema = z.object({
  name: z
    .string({ message: "Name must be string" })
    .min(2, { message: "Name must be at least 2 characters long." })
    .max(50, { message: "Name cannot exceed 50 characters." }),
  username: z
    .string({ message: "Username must be string" })
    .min(3, { message: "Username must be at least 3 characters long." })
    .max(30, { message: "Username cannot exceed 30 characters." })
    .regex(/^[a-zA-Z0-9_]+$/, {
      message: "Username can only contain letters, numbers, and underscores.",
    }),
  email: z
    .string({ message: "Email must be string" })
    .trim()
    .email({ message: "Invalid email address format." })
    .min(5, { message: "Email must be at least 5 characters long." })
    .max(100, { message: "Email cannot exceed 100 characters." })
    .toLowerCase(),
  password: z
    .string({ message: "Password must be string" })
    .min(8, { message: "Password must be at least 8 characters long." }),
  phone: z
    .string({ message: "Phone number must be string" })
    .regex(/^(?:\+880|0)1[3-9]\d{8}$/, {
      message:
        "Phone number must be valid for Bangladesh. Format: +8801XXXXXXXXX or 01XXXXXXXXX",
    })
    .optional(),
  role: z
    .enum([Role.CANDIDATE, Role.EMPLOYER], {
      message: "Role must be either CANDIDATE or EMPLOYER",
    })
    .default(Role.CANDIDATE),
});

/**
 * Update User Validation Schema
 */
export const updateUserZodSchema = z.object({
  name: z
    .string({ message: "Name must be string" })
    .min(2, { message: "Name must be at least 2 characters long." })
    .max(50, { message: "Name cannot exceed 50 characters." })
    .optional(),

  username: z
    .string({ message: "Username must be string" })
    .min(3, { message: "Username must be at least 3 characters long." })
    .max(30, { message: "Username cannot exceed 30 characters." })
    .regex(/^[a-zA-Z0-9_]+$/, {
      message: "Username can only contain letters, numbers, and underscores.",
    })
    .optional(),

  phone: z
    .string({ message: "Phone number must be string" })
    .regex(/^(?:\+880|0)1[3-9]\d{8}$/, {
      message:
        "Phone number must be valid for Bangladesh. Format: +8801XXXXXXXXX or 01XXXXXXXXX",
    })
    .optional(),

  avatar: z
    .string({ message: "Avatar must be string" })
    .url({ message: "Avatar must be a valid URL." })
    .optional(),

  coverImage: z
    .string({ message: "Cover image must be string" })
    .url({ message: "Cover image must be a valid URL." })
    .optional(),

  bio: z
    .string({ message: "Bio must be string" })
    .max(500, { message: "Bio cannot exceed 500 characters." })
    .optional(),
  password: z.unknown().optional(),
  role: z.unknown().optional(),
  isBanned: z.unknown().optional(),
  isDeleted: z.unknown().optional(),
  accountStatus: z.unknown().optional(),
  isEmailVerified: z.unknown().optional(),
  email: z.unknown().optional(),
});
