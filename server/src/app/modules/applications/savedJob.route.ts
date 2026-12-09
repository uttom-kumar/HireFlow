import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { Role } from "../users/user.interface";
import { ApplicationController } from "./application.controller";

const router = express.Router();

router.get(
  "/",
  checkAuth(Role.CANDIDATE),
  ApplicationController.getSavedJobs
);

router.post(
  "/:jobId",
  checkAuth(Role.CANDIDATE),
  ApplicationController.saveJob
);

router.delete(
  "/:jobId",
  checkAuth(Role.CANDIDATE),
  ApplicationController.unsaveJob
);

export const savedJobRoutes = router;
