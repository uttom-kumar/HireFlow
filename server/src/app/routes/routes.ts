import { Router } from "express";
import { userRoutes } from "../modules/users/user.route";
import { authRouter } from "../modules/auth/auth.route";
import { companyRoutes } from "../modules/companies/company.route";
import { adminRoutes } from "../modules/admin/admin.route";
import { jobRoutes } from "../modules/jobs/job.route";
import { candidateRoutes } from "../modules/candidates/candidate.route";
import { applicationRoutes } from "../modules/applications/application.route";
import { savedJobRoutes } from "../modules/applications/savedJob.route";
import { analyticsRoutes } from "../modules/analytics/analytics.route";
import { interviewRoutes } from "../modules/interviews/interview.route";
import { notificationRoutes } from "../modules/notifications/notification.route";
import { paymentRoutes } from "../modules/payments/payment.route";

export const router = Router();

const moduleRoutes = [
  {
    path: "/auth",
    route: authRouter,
  },
  {
    path: "/user",
    route: userRoutes,
  },
  {
    path: "/companies",
    route: companyRoutes,
  },
  {
    path: "/admin",
    route: adminRoutes,
  },
  {
    path: "/jobs",
    route: jobRoutes,
  },
  {
    path: "/candidate",
    route: candidateRoutes,
  },
  {
    path: "/applications",
    route: applicationRoutes,
  },
  {
    path: "/saved-jobs",
    route: savedJobRoutes,
  },
  {
    path: "/notifications",
    route: notificationRoutes,
  },
  {
    path: "/interviews",
    route: interviewRoutes,
  },
  {
    path: "/analytics",
    route: analyticsRoutes,
  },
  {
    path: "/payments",
    route: paymentRoutes,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});