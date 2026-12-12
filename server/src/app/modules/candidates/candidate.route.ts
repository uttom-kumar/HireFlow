import express from "express";
import { resumeUpload } from "../../config/multer.config";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { CandidateController } from "./candidate.controller";
import {
  updateJobAlertZodSchema,
  upsertCandidateProfileZodSchema,
} from "./candidate.validation";

const router = express.Router();

router.get(
  "/profile",
  checkAuth(Role.CANDIDATE),
  CandidateController.getMyProfile
);

router.put(
  "/profile",
  checkAuth(Role.CANDIDATE),
  validateRequest(upsertCandidateProfileZodSchema),
  CandidateController.upsertMyProfile
);

router.post(
  "/resume",
  checkAuth(Role.CANDIDATE),
  resumeUpload.single("resume"),
  CandidateController.uploadResume
);

router.get(
  "/resume",
  checkAuth(Role.CANDIDATE),
  CandidateController.getMyResumeSignedUrl
);

router.delete(
  "/resume",
  checkAuth(Role.CANDIDATE),
  CandidateController.deleteMyResume
);

router.get(
  "/job-alerts",
  checkAuth(Role.CANDIDATE),
  CandidateController.getMyJobAlert
);

router.put(
  "/job-alerts",
  checkAuth(Role.CANDIDATE),
  validateRequest(updateJobAlertZodSchema),
  CandidateController.updateMyJobAlert
);

export const candidateRoutes = router;
