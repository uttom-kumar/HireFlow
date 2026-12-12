import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { InterviewController } from "../interviews/interview.controller";
import { scheduleInterviewZodSchema } from "../interviews/interview.validation";
import { MessageController } from "../messages/message.controller";
import { sendMessageZodSchema } from "../messages/message.validation";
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

router.post(
  "/:id/interviews",
  checkAuth(Role.EMPLOYER),
  validateRequest(scheduleInterviewZodSchema),
  InterviewController.scheduleInterview
);

router.get(
  "/:id/interviews",
  checkAuth(Role.CANDIDATE, Role.EMPLOYER),
  InterviewController.getApplicationInterviews
);

router.get(
  "/:id/messages",
  checkAuth(Role.CANDIDATE, Role.EMPLOYER),
  MessageController.getApplicationMessages
);

router.post(
  "/:id/messages",
  checkAuth(Role.CANDIDATE, Role.EMPLOYER),
  validateRequest(sendMessageZodSchema),
  MessageController.sendApplicationMessage
);

router.patch(
  "/:id/messages/read",
  checkAuth(Role.CANDIDATE, Role.EMPLOYER),
  MessageController.markApplicationMessagesRead
);

export const applicationRoutes = router;
