import { z } from "zod";
import { CompanyRole } from "./membership.interface";

const websiteSchema = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .url({ message: "Website must be a valid URL." })
    .max(200, { message: "Website URL cannot exceed 200 characters." }),
]);

const optionalTextSchema = (label: string, max: number) =>
  z
    .string({ message: `${label} must be a string.` })
    .trim()
    .max(max, { message: `${label} cannot exceed ${max} characters.` })
    .optional();

const companyFields = {
  name: z
    .string({ message: "Company name must be a string." })
    .trim()
    .min(2, { message: "Company name must be at least 2 characters long." })
    .max(100, { message: "Company name cannot exceed 100 characters." }),
  website: websiteSchema.optional(),
  industry: optionalTextSchema("Industry", 80),
  size: optionalTextSchema("Company size", 40),
  location: optionalTextSchema("Location", 120),
  about: optionalTextSchema("About", 2000),
};

export const createCompanyZodSchema = z.object(companyFields);

export const updateCompanyZodSchema = z.object({
  ...companyFields,
  name: companyFields.name.optional(),
});

export const inviteMemberZodSchema = z.object({
  email: z
    .string({ message: "Email must be a string." })
    .trim()
    .email({ message: "Please provide a valid email address." })
    .toLowerCase(),
  role: z
    .enum([CompanyRole.RECRUITER], {
      message: "Only RECRUITER role can be invited.",
    })
    .default(CompanyRole.RECRUITER),
});

export const respondInvitationZodSchema = z.object({
  action: z.enum(["ACCEPT", "DECLINE"], {
    message: "Action must be either ACCEPT or DECLINE.",
  }),
});
