import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { ApplicationController } from "./application.controller";
import {
  addApplicationNoteZodSchema,
  updateApplicationStageZodSchema,
} from "./application.validation";

const router = express.Router();

router.get(
  "/me",
  checkAuth(Role.CANDIDATE),
  ApplicationController.getMyApplications
);

router.get(
  "/:id",
  checkAuth(Role.CANDIDATE, Role.EMPLOYER),
  ApplicationController.getApplicationById
);

router.patch(
  "/:id/withdraw",
  checkAuth(Role.CANDIDATE),
  ApplicationController.withdrawApplication
);

router.patch(
  "/:id/stage",
  checkAuth(Role.EMPLOYER),
  validateRequest(updateApplicationStageZodSchema),
  ApplicationController.updateApplicationStage
);

router.post(
  "/:id/notes",
  checkAuth(Role.EMPLOYER),
  validateRequest(addApplicationNoteZodSchema),
  ApplicationController.addApplicationNote
);

router.get(
  "/:id/resume",
  checkAuth(Role.CANDIDATE, Role.EMPLOYER),
  ApplicationController.getApplicationResumeSignedUrl
);

export const applicationRoutes = router;
