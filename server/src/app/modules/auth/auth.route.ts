import express from "express";
import { AuthController } from "./auth.controller";
import { checkAuth } from "../../middleware/checkAuth";
import { Role } from "../users/user.interface";
import { validateRequest } from "../../middleware/validateRequest";
import {
  loginLimiter,
  otpSendLimiter,
  otpVerifyLimiter,
} from "../../middleware/rateLimiter";
import { changePasswordZodSchema, otpVerifiedZodSchema, PasswordChangeZodSchema, sendOtpZodSchema } from "./auth.validation";

const router = express.Router();

router.post("/login", loginLimiter, AuthController.Login);
router.post("/logout", AuthController.Logout);

router.post(
  "/change-password",
  checkAuth(...Object.values(Role)),
  validateRequest(changePasswordZodSchema),
  AuthController.changePassword
);

router.post(
  "/send-otp",
  otpSendLimiter,
  validateRequest(sendOtpZodSchema),
  AuthController.sendOtp
);

router.post(
  "/otp-verified",
  otpVerifyLimiter,
  validateRequest(otpVerifiedZodSchema),
  AuthController.otpVerified
);

router.post(
  "/password-reset",
  validateRequest(PasswordChangeZodSchema),
  AuthController.passwordReset
);



export const authRouter = router;
