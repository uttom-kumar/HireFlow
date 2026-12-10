import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { Role } from "../users/user.interface";
import { NotificationController } from "./notification.controller";

const router = express.Router();

router.get(
  "/",
  checkAuth(...Object.values(Role)),
  NotificationController.getMyNotifications
);

router.get(
  "/unread-count",
  checkAuth(...Object.values(Role)),
  NotificationController.getUnreadCount
);

router.patch(
  "/read-all",
  checkAuth(...Object.values(Role)),
  NotificationController.markAllAsRead
);

router.patch(
  "/:id/read",
  checkAuth(...Object.values(Role)),
  NotificationController.markAsRead
);

export const notificationRoutes = router;
