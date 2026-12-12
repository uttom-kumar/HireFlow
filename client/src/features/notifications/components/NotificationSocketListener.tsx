"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { messageApi } from "@/features/messages/messageApi";
import { notificationApi } from "@/features/notifications/notificationApi";
import {
  playNotificationSound,
  setupNotificationAudioUnlock,
} from "@/lib/notificationSound";
import { getSocketClient } from "@/lib/socket";
import { baseApi } from "@/store/api/baseApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type {
  INotification,
  NotificationType,
} from "@/types/notification.types";

function getSafeInternalLink(link?: string): string | null {
  if (!link) return null;
  if (link.startsWith("/") && !link.startsWith("//")) {
    return link;
  }
  return null;
}

function getDomainTagsForNotification(type: NotificationType) {
  switch (type) {
    case "APPLICATION_RECEIVED":
    case "STAGE_CHANGED":
      return ["Application" as const];
    case "COMPANY_VERIFIED":
      return ["Company" as const];
    case "JOB_MODERATED":
      return ["Job" as const];
    case "TEAM_INVITED":
      return ["CompanyInvitation" as const];
    case "INTERVIEW_SCHEDULED":
    case "INTERVIEW_RESCHEDULED":
    case "INTERVIEW_CANCELLED":
      return ["Interview" as const];
    case "MESSAGE_RECEIVED":
      return ["Message" as const];
    default:
      return [];
  }
}

export function NotificationSocketListener() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user, isAuthenticated, isAuthInitialized } = useAppSelector(
    (state) => state.auth
  );
  const hadConnectedRef = useRef(false);

  const userId = user?._id;
  const shouldConnect = Boolean(isAuthInitialized && isAuthenticated && userId);

  useEffect(() => {
    const socket = getSocketClient();
    if (!socket) return;

    if (!shouldConnect) {
      hadConnectedRef.current = false;
      if (socket.connected) {
        socket.disconnect();
      }
      return;
    }

    const cleanupAudioUnlock = setupNotificationAudioUnlock();

    const invalidateNotifications = () => {
      dispatch(
        notificationApi.util.invalidateTags([
          { type: "Notification", id: "UNREAD_COUNT" },
          { type: "Notification", id: "LIST" },
        ])
      );
    };

    const handleConnect = () => {
      if (hadConnectedRef.current) {
        invalidateNotifications();
        dispatch(baseApi.util.invalidateTags(["Message"]));
      }
      hadConnectedRef.current = true;
    };

    const handleMessageEvent = (payload?: { applicationId?: string }) => {
      dispatch(
        messageApi.util.invalidateTags(
          payload?.applicationId
            ? [{ type: "Message", id: payload.applicationId }]
            : ["Message"]
        )
      );
    };

    const handleNewNotification = (notification: INotification) => {
      invalidateNotifications();

      const domainTags = getDomainTagsForNotification(notification.type);
      if (domainTags.length > 0) {
        dispatch(baseApi.util.invalidateTags(domainTags));
      }

      void playNotificationSound(notification._id);

      const targetLink = getSafeInternalLink(notification.link);
      toast.info(notification.title, {
        id: `notif-${notification._id}`,
        description: notification.text,
        ...(targetLink
          ? {
              action: {
                label: "View",
                onClick: () => router.push(targetLink),
              },
            }
          : {}),
      });
    };

    const handleNotificationSync = () => {
      invalidateNotifications();
    };

    socket.on("connect", handleConnect);
    socket.on("notification:new", handleNewNotification);
    socket.on("notification:sync", handleNotificationSync);
    socket.on("message:new", handleMessageEvent);
    socket.on("message:read", handleMessageEvent);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      cleanupAudioUnlock();
      socket.off("connect", handleConnect);
      socket.off("notification:new", handleNewNotification);
      socket.off("notification:sync", handleNotificationSync);
      socket.off("message:new", handleMessageEvent);
      socket.off("message:read", handleMessageEvent);
      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [dispatch, router, shouldConnect, userId]);

  return null;
}
