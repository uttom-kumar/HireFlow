import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { InterviewController } from "./interview.controller";
import {
  rescheduleInterviewZodSchema,
  updateInterviewStatusZodSchema,
} from "./interview.validation";

const router = express.Router();

router.get(
  "/me",
  checkAuth(Role.CANDIDATE),
  InterviewController.getMyInterviews
);

router.patch(
  "/:id",
  checkAuth(Role.EMPLOYER),
  validateRequest(rescheduleInterviewZodSchema),
  InterviewController.rescheduleInterview
);

router.patch(
  "/:id/status",
  checkAuth(Role.EMPLOYER),
  validateRequest(updateInterviewStatusZodSchema),
  InterviewController.updateInterviewStatus
);

export const interviewRoutes = router;
