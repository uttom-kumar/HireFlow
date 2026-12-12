"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useGetVapidPublicKeyQuery,
  useSubscribePushMutation,
  useUnsubscribePushMutation,
} from "@/features/notifications/notificationApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import {
  getBrowserNotificationPermission,
  getCurrentBrowserPushSubscription,
  isWebPushSupported,
  notifyPushStateChanged,
  PUSH_STATE_SYNC_EVENT,
  subscribeBrowserToPush,
  unsubscribeBrowserFromPush,
} from "@/lib/webPush";
import { useAppSelector } from "@/store/hooks";

export function useDesktopPush() {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const canUsePush = Boolean(isAuthenticated && user);

  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("unsupported");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const { data: vapidRes } = useGetVapidPublicKeyQuery(undefined, {
    skip: !canUsePush || !isSupported,
  });

  const [subscribePush] = useSubscribePushMutation();
  const [unsubscribePush] = useUnsubscribePushMutation();

  const publicKey = vapidRes?.data?.publicKey ?? null;
  const isServerPushEnabled = Boolean(vapidRes?.data?.enabled && publicKey);

  const syncPushStatus = useCallback(async () => {
    const supported = isWebPushSupported();
    setIsSupported(supported);

    if (!supported) {
      setPermission("unsupported");
      setIsSubscribed(false);
      return;
    }

    setPermission(getBrowserNotificationPermission());

    if (!canUsePush) {
      setIsSubscribed(false);
      return;
    }

    try {
      const sub = await getCurrentBrowserPushSubscription();
      setIsSubscribed(Boolean(sub));
    } catch {
      setIsSubscribed(false);
    }
  }, [canUsePush]);

  useEffect(() => {
    void syncPushStatus();

    const handleSync = () => {
      void syncPushStatus();
    };

    window.addEventListener("focus", handleSync);
    window.addEventListener(PUSH_STATE_SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener("focus", handleSync);
      window.removeEventListener(PUSH_STATE_SYNC_EVENT, handleSync);
    };
  }, [syncPushStatus]);

  const toggleDesktopPush = useCallback(async () => {
    if (isToggling) return;

    if (!isSupported) {
      toast.error("Desktop push alerts are not supported in this browser.");
      return;
    }

    setIsToggling(true);
    try {
      if (isSubscribed) {
        const endpoint = await unsubscribeBrowserFromPush();
        if (endpoint) {
          await unsubscribePush({ endpoint }).unwrap();
        }
        setIsSubscribed(false);
        setPermission(getBrowserNotificationPermission());
        notifyPushStateChanged();
        toast.success("Desktop alerts turned off for this browser.");
        return;
      }

      if (!isServerPushEnabled || !publicKey) {
        toast.error("Desktop push alerts are not configured on the server yet.");
        return;
      }

      const payload = await subscribeBrowserToPush(publicKey);
      await subscribePush(payload).unwrap();
      setIsSubscribed(true);
      setPermission(getBrowserNotificationPermission());
      notifyPushStateChanged();
      toast.success(
        "Desktop alerts enabled! You will receive Windows alerts even when tabs are closed."
      );
    } catch (err) {
      setPermission(getBrowserNotificationPermission());
      toast.error(
        getApiErrorMessage(err, "Could not update desktop alert settings.")
      );
    } finally {
      setIsToggling(false);
    }
  }, [
    isServerPushEnabled,
    isSubscribed,
    isSupported,
    isToggling,
    publicKey,
    subscribePush,
    unsubscribePush,
  ]);

  return {
    isSupported,
    isServerPushEnabled,
    permission,
    isSubscribed,
    isToggling,
    toggleDesktopPush,
  };
}
