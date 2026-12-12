import httpStatus from "http-status-codes";
import mongoose, { Types } from "mongoose";
import { emitToUser } from "../../config/socket";
import {
  getVapidPublicKey,
  isWebPushConfigured,
  sendWebPushNotification,
} from "../../config/webPush";
import AppError from "../../errorHelpers/appError";
import { buildMeta, parsePagination } from "../../utility/queryHelper";
import { MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { NotificationType } from "./notification.interface";
import { Notification } from "./notification.model";
import { PushSubscribeInput } from "./notification.validation";
import { PushSubscription } from "./pushSubscription.model";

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

    const insertedDocs = await Notification.insertMany(docs, { ordered: false });

    for (const doc of insertedDocs) {
      emitToUser(doc.userId.toString(), "notification:new", doc.toObject());
    }

    await sendPushForInsertedNotifications(insertedDocs);
  } catch (error) {
    // Notifications must never break the primary user action
    // eslint-disable-next-line no-console
    console.error("Failed to create notifications:", error);
  }
};

const sendPushForInsertedNotifications = async (
  insertedDocs: Array<{
    _id: Types.ObjectId;
    userId: Types.ObjectId;
    type: NotificationType;
    title: string;
    text: string;
    link?: string;
  }>
) => {
  if (!isWebPushConfigured() || insertedDocs.length === 0) {
    return;
  }

  try {
    const userObjectIds = Array.from(
      new Set(insertedDocs.map((doc) => doc.userId.toString()))
    ).map((id) => new Types.ObjectId(id));

    const subscriptions = await PushSubscription.find({
      userId: { $in: userObjectIds },
    }).lean();

    if (subscriptions.length === 0) {
      return;
    }

    const subsByUser = new Map<string, typeof subscriptions>();
    for (const sub of subscriptions) {
      const key = sub.userId.toString();
      const list = subsByUser.get(key) ?? [];
      list.push(sub);
      subsByUser.set(key, list);
    }

    const expiredEndpoints = new Set<string>();
    const pushTasks: Array<Promise<void>> = [];

    for (const doc of insertedDocs) {
      const userSubs = subsByUser.get(doc.userId.toString());
      if (!userSubs || userSubs.length === 0) continue;

      const notificationId = doc._id.toString();
      const payload = {
        title: doc.title,
        body: doc.text,
        link: doc.link || "/notifications",
        notificationId,
        type: doc.type,
        tag: `hireflow-${notificationId}`,
      };

      for (const sub of userSubs) {
        pushTasks.push(
          sendWebPushNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            payload
          )
            .then(() => undefined)
            .catch((err: unknown) => {
              const statusCode =
                typeof err === "object" && err !== null && "statusCode" in err
                  ? (err as { statusCode?: number }).statusCode
                  : undefined;

              if (statusCode === 404 || statusCode === 410) {
                expiredEndpoints.add(sub.endpoint);
              }
            })
        );
      }
    }

    await Promise.allSettled(pushTasks);

    if (expiredEndpoints.size > 0) {
      await PushSubscription.deleteMany({
        endpoint: { $in: Array.from(expiredEndpoints) },
      });
    }
  } catch (error) {
    // Web Push failure must never break notifications or main API flows
    // eslint-disable-next-line no-console
    console.error("Failed to send web push notifications:", error);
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
    emitToUser(userId, "notification:sync", {
      action: "read",
      notificationId,
    });
  }

  return notification;
};

const markAllAsRead = async (userId: string) => {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true } }
  );

  const modifiedCount = result.modifiedCount ?? 0;
  if (modifiedCount > 0) {
    emitToUser(userId, "notification:sync", { action: "readAll" });
  }

  return {
    modifiedCount,
  };
};

const getVapidPublicKeyInfo = () => {
  const publicKey = getVapidPublicKey();
  return {
    enabled: Boolean(publicKey),
    publicKey,
  };
};

const subscribePush = async (
  userId: string,
  payload: PushSubscribeInput,
  userAgent?: string
) => {
  const subscription = await PushSubscription.findOneAndUpdate(
    { endpoint: payload.endpoint },
    {
      $set: {
        userId: new Types.ObjectId(userId),
        endpoint: payload.endpoint,
        keys: payload.keys,
        userAgent: (userAgent ?? "").slice(0, 500),
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  )
    .select("_id endpoint createdAt updatedAt")
    .lean();

  return subscription;
};

const unsubscribePush = async (userId: string, endpoint: string) => {
  const result = await PushSubscription.deleteOne({
    userId: new Types.ObjectId(userId),
    endpoint,
  });

  return {
    deletedCount: result.deletedCount ?? 0,
  };
};

export const NotificationServices = {
  createNotificationsForUsers,
  notifyCompanyMembers,
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  getVapidPublicKeyInfo,
  subscribePush,
  unsubscribePush,
};
