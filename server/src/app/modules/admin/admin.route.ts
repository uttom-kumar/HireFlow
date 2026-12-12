import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { AdminController } from "./admin.controller";
import {
  moderateJobZodSchema,
  updateUserStatusZodSchema,
  verifyCompanyZodSchema,
} from "./admin.validation";

const router = express.Router();

router.get(
  "/companies",
  checkAuth(Role.SUPER_ADMIN),
  AdminController.getAdminCompanies
);

router.patch(
  "/companies/:id/verify",
  checkAuth(Role.SUPER_ADMIN),
  validateRequest(verifyCompanyZodSchema),
  AdminController.verifyCompany
);

router.get(
  "/users",
  checkAuth(Role.SUPER_ADMIN),
  AdminController.getAdminUsers
);

router.patch(
  "/users/:id/status",
  checkAuth(Role.SUPER_ADMIN),
  validateRequest(updateUserStatusZodSchema),
  AdminController.updateUserStatus
);

router.get(
  "/jobs",
  checkAuth(Role.SUPER_ADMIN),
  AdminController.getAdminJobs
);

router.patch(
  "/jobs/:id/moderate",
  checkAuth(Role.SUPER_ADMIN),
  validateRequest(moderateJobZodSchema),
  AdminController.moderateJob
);

router.get(
  "/audit-logs",
  checkAuth(Role.SUPER_ADMIN),
  AdminController.getAuditLogs
);

export const adminRoutes = router;
