import { envVars } from "./env";

const DEV_LOCAL_ORIGINS = ["http://localhost:3000", "http://localhost:3001"];

export const normalizeOrigin = (url: string): string =>
  url.trim().replace(/\/+$/, "");

export const getAllowedOrigins = (
  nodeEnv: string = envVars.NODE_ENV,
  frontendUrl: string = envVars.FRONTEND_URL
): string[] => {
  const configuredOrigins = frontendUrl
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  if (nodeEnv === "production") {
    return Array.from(new Set(configuredOrigins));
  }

  return Array.from(new Set([...configuredOrigins, ...DEV_LOCAL_ORIGINS]));
};
