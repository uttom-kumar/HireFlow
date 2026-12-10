import httpStatus from "http-status-codes";
import mongoose, { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import { buildMeta, parsePagination } from "../../utility/queryHelper";
import { MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { NotificationType } from "./notification.interface";
import { Notification } from "./notification.model";

export interface CreateNotificationPayload {
  type: NotificationType;
  title: string;
  text: string;
  link?: string;
}

const createNotificationsForUsers = async (
  userIds: Array<string | Types.ObjectId | undefined | null>,
  payload: CreateNotificationPayload
) => {
  try {
    const uniqueIds = Array.from(
      new Set(
        userIds
          .filter((id): id is string | Types.ObjectId => Boolean(id))
          .map((id) => id.toString())
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
      )
    );

    if (uniqueIds.length === 0) return;

    const docs = uniqueIds.map((id) => ({
      userId: new Types.ObjectId(id),
      type: payload.type,
      title: payload.title.slice(0, 120),
      text: payload.text.slice(0, 500),
      link: payload.link ?? "",
      isRead: false,
    }));

    await Notification.insertMany(docs, { ordered: false });
  } catch (error) {
    // Notifications must never break the primary user action
    // eslint-disable-next-line no-console
    console.error("Failed to create notifications:", error);
  }
};

const notifyCompanyMembers = async (
  companyId: string | Types.ObjectId,
  fallbackUserIds: Array<string | Types.ObjectId | undefined | null>,
  payload: CreateNotificationPayload
) => {
  try {
    const memberships = await Membership.find({
      companyId,
      status: MembershipStatus.ACTIVE,
    })
      .select("userId")
      .lean();

    const recipientIds: Array<string | Types.ObjectId | undefined | null> = [
      ...memberships.map((m) => m.userId),
      ...fallbackUserIds,
    ];

    await createNotificationsForUsers(recipientIds, payload);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to notify company members:", error);
  }
};

const getMyNotifications = async (
  userId: string,
  query: Record<string, unknown>
) => {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = { userId };

  if (query.isRead === "true" || query.isRead === true) {
    filter.isRead = true;
  } else if (query.isRead === "false" || query.isRead === false) {
    filter.isRead = false;
  }

  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  return {
    notifications,
    meta: buildMeta(page, limit, total),
  };
};

const getUnreadCount = async (userId: string) => {
  const unreadCount = await Notification.countDocuments({
    userId,
    isRead: false,
  });

  return { unreadCount };
};

const markAsRead = async (notificationId: string, userId: string) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    throw new AppError(httpStatus.NOT_FOUND, "Notification not found.");
  }

  if (notification.userId.toString() !== userId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not permitted to update this notification."
    );
  }

  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }

  return notification;
};

const markAllAsRead = async (userId: string) => {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true } }
  );

  return {
    modifiedCount: result.modifiedCount ?? 0,
  };
};

export const NotificationServices = {
  createNotificationsForUsers,
  notifyCompanyMembers,
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
