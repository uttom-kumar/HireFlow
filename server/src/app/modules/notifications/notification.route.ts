import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { Role } from "../users/user.interface";
import { NotificationController } from "./notification.controller";
import {
  pushSubscribeZodSchema,
  pushUnsubscribeZodSchema,
} from "./notification.validation";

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

router.get(
  "/push/vapid-public-key",
  checkAuth(...Object.values(Role)),
  NotificationController.getPushPublicKey
);

router.post(
  "/push/subscribe",
  checkAuth(...Object.values(Role)),
  validateRequest(pushSubscribeZodSchema),
  NotificationController.subscribePush
);

router.delete(
  "/push/unsubscribe",
  checkAuth(...Object.values(Role)),
  validateRequest(pushUnsubscribeZodSchema),
  NotificationController.unsubscribePush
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
