import webpush from "web-push";
import { envVars } from "./env";

export interface WebPushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface WebPushPayload {
  title: string;
  body: string;
  link?: string;
  notificationId?: string;
  type?: string;
  tag?: string;
}

const DEFAULT_VAPID_SUBJECT = "mailto:notifications@hireflow.local";

function getVapidConfig() {
  const publicKey =
    process.env.VAPID_PUBLIC_KEY?.trim() || envVars.VAPID_PUBLIC_KEY;
  const privateKey =
    process.env.VAPID_PRIVATE_KEY?.trim() || envVars.VAPID_PRIVATE_KEY;
  const subject =
    process.env.VAPID_SUBJECT?.trim() ||
    envVars.VAPID_SUBJECT ||
    DEFAULT_VAPID_SUBJECT;

  return { publicKey, privateKey, subject };
}

export const isWebPushConfigured = (): boolean => {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
};

export const getVapidPublicKey = (): string | null => {
  const { publicKey, privateKey } = getVapidConfig();
  if (!publicKey || !privateKey) return null;
  return publicKey;
};

export const sendWebPushNotification = async (
  subscription: WebPushSubscriptionInput,
  payload: WebPushPayload
) => {
  const { publicKey, privateKey, subject } = getVapidConfig();
  if (!publicKey || !privateKey) {
    return null;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  return webpush.sendNotification(
    {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
    },
    JSON.stringify(payload)
  );
};
