import { API_BASE_URL } from "@/lib/apiClient";
import type { PushSubscriptionPayload } from "@/types/notification.types";

const SW_PATH = "/sw.js";
export const PUSH_STATE_SYNC_EVENT = "hireflow:push-state-change";

export function isWebPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function getBrowserNotificationPermission():
  | NotificationPermission
  | "unsupported" {
  if (!isWebPushSupported()) return "unsupported";
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isWebPushSupported()) return null;

  await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
  return navigator.serviceWorker.ready;
}

export async function getCurrentBrowserPushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;

  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

export function serializePushSubscription(
  subscription: PushSubscription
): PushSubscriptionPayload | null {
  const json = subscription.toJSON();
  const endpoint = json.endpoint;
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;

  if (!endpoint || !p256dh || !auth) {
    return null;
  }

  return {
    endpoint,
    keys: {
      p256dh,
      auth,
    },
  };
}

export async function subscribeBrowserToPush(
  vapidPublicKey: string
): Promise<PushSubscriptionPayload> {
  if (!isWebPushSupported()) {
    throw new Error("Desktop push notifications are not supported in this browser.");
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

  if (permission === "denied") {
    throw new Error(
      "Notifications are blocked by your browser. Allow notifications in site settings to enable desktop alerts."
    );
  }

  if (permission !== "granted") {
    throw new Error("Notification permission was dismissed.");
  }

  const registration = await registerPushServiceWorker();
  if (!registration) {
    throw new Error("Service worker registration failed.");
  }

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
  }

  const serialized = serializePushSubscription(subscription);
  if (!serialized) {
    throw new Error("Failed to read browser push subscription keys.");
  }

  return serialized;
}

export async function unsubscribeBrowserFromPush(): Promise<string | null> {
  const subscription = await getCurrentBrowserPushSubscription();
  if (!subscription) return null;

  const { endpoint } = subscription;
  await subscription.unsubscribe();
  return endpoint;
}

export async function cleanupPushOnLogout(): Promise<void> {
  try {
    const endpoint = await unsubscribeBrowserFromPush();
    if (!endpoint) return;

    await fetch(`${API_BASE_URL}/notifications/push/unsubscribe`, {
      method: "DELETE",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ endpoint }),
    });
  } catch {
    // Cleanup must never block user logout
  }
}

export function notifyPushStateChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PUSH_STATE_SYNC_EVENT));
  }
}
