import { z } from "zod";
import { VerifyStatus } from "../companies/company.interface";
import { AccountStatus } from "../users/user.interface";

export const verifyCompanyZodSchema = z
  .object({
    status: z.enum([VerifyStatus.APPROVED, VerifyStatus.REJECTED], {
      message: "Status must be either APPROVED or REJECTED.",
    }),
    rejectReason: z
      .string({ message: "Reject reason must be a string." })
      .trim()
      .max(500, { message: "Reject reason cannot exceed 500 characters." })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === VerifyStatus.REJECTED && !data.rejectReason) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectReason"],
        message: "Reject reason is required when rejecting a company.",
      });
    }
  });

export const updateUserStatusZodSchema = z.object({
  accountStatus: z.enum([AccountStatus.ACTIVE, AccountStatus.BLOCKED], {
    message: "Account status must be either ACTIVE or BLOCKED.",
  }),
});
