import { Role } from "@/types/auth.types";

const RESET_SESSION_KEY = "hireflow_password_reset";

export interface ResetSession {
  email: string;
  resetToken: string;
}

export const getDashboardPathByRole = (role: Role): string => {
  switch (role) {
    case "CANDIDATE":
      return "/candidate";
    case "EMPLOYER":
      return "/employer";
    case "SUPER_ADMIN":
      return "/admin";
    default:
      return "/";
  }
};

export const saveResetSession = (session: ResetSession) => {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(RESET_SESSION_KEY, JSON.stringify(session));
};

export const readResetSessionRaw = (): string | null => {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(RESET_SESSION_KEY);
};

export const parseResetSession = (raw: string | null): ResetSession | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ResetSession>;
    if (parsed.email && parsed.resetToken) {
      return { email: parsed.email, resetToken: parsed.resetToken };
    }
    return null;
  } catch {
    return null;
  }
};

export const clearResetSession = () => {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(RESET_SESSION_KEY);
};
