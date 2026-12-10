import rateLimit from "express-rate-limit";

const createRateLimiter = (windowMs: number, max: number, message: string) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.DISABLE_RATE_LIMIT === "true",
    message: {
      success: false,
      message,
    },
  });

export const loginLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  "Too many login attempts. Please try again after 15 minutes."
);

export const otpSendLimiter = createRateLimiter(
  15 * 60 * 1000,
  5,
  "Too many OTP requests. Please try again after 15 minutes."
);

export const otpVerifyLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  "Too many OTP verification attempts. Please try again after 15 minutes."
);
