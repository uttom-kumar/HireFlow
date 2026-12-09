import { CookieOptions, Response } from "express";
import { envVars } from "../config/env";

export interface AuthToken {
  accessToken?: string;
  refreshToken?: string;
}

const getAuthCookieOptions = (): CookieOptions => {
  const isProduction = envVars.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
};

export const setAuthCookie = (res: Response, tokenInfo: AuthToken) => {
  const cookieOptions = getAuthCookieOptions();

  if (tokenInfo.accessToken) {
    res.cookie("accessToken", tokenInfo.accessToken, {
      ...cookieOptions,
      maxAge: 1000 * 60 * 60 * 24,
    });
  }

  if (tokenInfo.refreshToken) {
    res.cookie("refreshToken", tokenInfo.refreshToken, {
      ...cookieOptions,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
  }
};

export const clearAuthCookie = (res: Response) => {
  const cookieOptions = getAuthCookieOptions();

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);
};

export const DEVICE_COOKIE_NAME = "hf_device_id";

export const setDeviceCookie = (res: Response, deviceId: string) => {
  const cookieOptions = getAuthCookieOptions();

  res.cookie(DEVICE_COOKIE_NAME, deviceId, {
    ...cookieOptions,
    maxAge: 1000 * 60 * 60 * 24 * 365,
  });
};