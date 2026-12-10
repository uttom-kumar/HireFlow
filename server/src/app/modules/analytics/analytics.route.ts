import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { Role } from "../users/user.interface";
import { AnalyticsController } from "./analytics.controller";

const router = express.Router();

router.get(
  "/employer",
  checkAuth(Role.EMPLOYER),
  AnalyticsController.getEmployerAnalytics
);

export const analyticsRoutes = router;
