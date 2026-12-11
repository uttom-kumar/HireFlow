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

router.get(
  "/admin/overview",
  checkAuth(Role.SUPER_ADMIN),
  AnalyticsController.getAdminOverviewAnalytics
);

export const analyticsRoutes = router;
