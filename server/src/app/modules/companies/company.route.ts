import express from "express";
import { companyLogoUpload } from "../../config/multer.config";
import { checkAuth } from "../../middleware/checkAuth";
import { optionalAuth } from "../../middleware/optionalAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { CompanyController } from "./company.controller";
import {
  createCompanyZodSchema,
  inviteMemberZodSchema,
  respondInvitationZodSchema,
  updateCompanyZodSchema,
} from "./company.validation";

const router = express.Router();

router.post(
  "/",
  checkAuth(Role.EMPLOYER),
  companyLogoUpload.single("logo"),
  validateRequest(createCompanyZodSchema),
  CompanyController.createCompany
);

router.get("/me", checkAuth(Role.EMPLOYER), CompanyController.getMyCompany);

router.get(
  "/me/members",
  checkAuth(Role.EMPLOYER),
  CompanyController.getCompanyMembers
);

router.get(
  "/invitations/me",
  checkAuth(Role.EMPLOYER),
  CompanyController.getMyInvitations
);

router.patch(
  "/invitations/:id/respond",
  checkAuth(Role.EMPLOYER),
  validateRequest(respondInvitationZodSchema),
  CompanyController.respondToInvitation
);

router.post(
  "/:id/members",
  checkAuth(Role.EMPLOYER),
  validateRequest(inviteMemberZodSchema),
  CompanyController.inviteMember
);

router.delete(
  "/:id/members/:memberId",
  checkAuth(Role.EMPLOYER),
  CompanyController.removeMember
);

router.patch(
  "/:id",
  checkAuth(Role.EMPLOYER),
  companyLogoUpload.single("logo"),
  validateRequest(updateCompanyZodSchema),
  CompanyController.updateCompany
);

router.get("/", CompanyController.getApprovedCompanies);
router.get("/:slug", optionalAuth, CompanyController.getCompanyBySlug);

export const companyRoutes = router;
