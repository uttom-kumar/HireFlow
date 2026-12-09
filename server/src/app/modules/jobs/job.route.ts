import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { optionalAuth } from "../../middleware/optionalAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { JobController } from "./job.controller";
import {
  createJobZodSchema,
  updateJobStatusZodSchema,
  updateJobZodSchema,
} from "./job.validation";

const router = express.Router();

router.post(
  "/",
  checkAuth(Role.EMPLOYER),
  validateRequest(createJobZodSchema),
  JobController.createJob
);

router.get(
  "/company/me",
  checkAuth(Role.EMPLOYER),
  JobController.getMyCompanyJobs
);

router.get("/", JobController.getPublicJobs);

router.get("/:id", optionalAuth, JobController.getJobById);

router.patch(
  "/:id",
  checkAuth(Role.EMPLOYER),
  validateRequest(updateJobZodSchema),
  JobController.updateJob
);

router.patch(
  "/:id/status",
  checkAuth(Role.EMPLOYER),
  validateRequest(updateJobStatusZodSchema),
  JobController.updateJobStatus
);

router.delete("/:id", checkAuth(Role.EMPLOYER), JobController.deleteJob);

export const jobRoutes = router;
