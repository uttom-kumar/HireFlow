import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { NotificationServices } from "./notification.service";

const getMyNotifications = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await NotificationServices.getMyNotifications(
      decodedToken.userId,
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Notifications retrieved successfully.",
      data: result.notifications,
      meta: result.meta,
    });
  }
);

const getUnreadCount = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await NotificationServices.getUnreadCount(
      decodedToken.userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Unread notification count retrieved successfully.",
      data: result,
    });
  }
);

const markAsRead = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const notification = await NotificationServices.markAsRead(
    req.params.id as string,
    decodedToken.userId
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notification marked as read.",
    data: notification,
  });
});

const markAllAsRead = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const result = await NotificationServices.markAllAsRead(decodedToken.userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All notifications marked as read.",
    data: result,
  });
});

const getPushPublicKey = catchAsyncHandler(
  async (_req: Request, res: Response) => {
    const result = NotificationServices.getVapidPublicKeyInfo();

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Push public key retrieved successfully.",
      data: result,
    });
  }
);

const subscribePush = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const subscription = await NotificationServices.subscribePush(
    decodedToken.userId,
    req.body,
    req.get("user-agent")
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Push subscription saved successfully.",
    data: subscription,
  });
});

const unsubscribePush = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await NotificationServices.unsubscribePush(
      decodedToken.userId,
      req.body.endpoint
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Push subscription removed successfully.",
      data: result,
    });
  }
);

export const NotificationController = {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  getPushPublicKey,
  subscribePush,
  unsubscribePush,
};
