import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "@/lib/apiClient";

let socketInstance: Socket | null = null;
let cachedSocketUrl: string | null = null;

export function resolveSocketUrl(): string | null {
  const explicitUrl = process.env.NEXT_PUBLIC_SOCKET_URL?.trim().replace(
    /\/+$/,
    ""
  );
  if (explicitUrl) {
    return explicitUrl;
  }

  if (
    API_BASE_URL.startsWith("http://") ||
    API_BASE_URL.startsWith("https://")
  ) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return null;
    }
  }

  return null;
}

export function getSocketClient(): Socket | null {
  if (typeof window === "undefined") return null;

  const targetUrl = resolveSocketUrl();
  if (!targetUrl) return null;

  if (!socketInstance || cachedSocketUrl !== targetUrl) {
    if (socketInstance) {
      socketInstance.disconnect();
    }
    cachedSocketUrl = targetUrl;
    socketInstance = io(targetUrl, {
      withCredentials: true,
      autoConnect: false,
      transports: ["websocket", "polling"],
    });
  }

  return socketInstance;
}
