import crypto from "node:crypto";
import httpStatus from "http-status-codes";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/appError";
import { User } from "../users/user.model";
import { IUser } from "../users/user.interface";
import bcryptjs from "bcryptjs";
import {
  createNewAccessTokenWithRefreshToken,
  createUserTokens,
} from "../../utility/userToken";
import { JwtPayload } from "jsonwebtoken";
import { EmailSend } from "../../utility/EmailSend";
import { Otp } from "./otp.model";

const MAX_OTP_ATTEMPTS = 5;

const hashResetToken = (token: string): string =>
  crypto.createHash("sha256").update(token).digest("hex");

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const getTestBypassOtp = (): number | null => {
  if (envVars.NODE_ENV !== "test") return null;
  const parsed = Number(process.env.E2E_TEST_OTP || "123456");
  return Number.isInteger(parsed) && parsed >= 100000 && parsed <= 999999
    ? parsed
    : 123456;
};

const Login = async (payload: Partial<IUser>) => {
  const { email, password } = payload;
  const normalizedEmail = email ? normalizeEmail(email) : "";

  const isUserExist = await User.findOne({ email: normalizedEmail }).select("+password");

  if (!isUserExist) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "User does not exist! Please register."
    );
  }

  // Check account status
  if (isUserExist.accountStatus === "INACTIVE") {
    throw new AppError(httpStatus.BAD_REQUEST, "Your account is inactive!");
  }
  if (isUserExist.accountStatus === "BLOCKED") {
    throw new AppError(httpStatus.BAD_REQUEST, "Your account is blocked!");
  }
  // Check deleted account
  if (isUserExist.isDeleted) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Your account has been deleted!"
    );
  }
  // Check banned account
  if (isUserExist.isBanned) {
    throw new AppError(httpStatus.FORBIDDEN, "Your account has been banned!");
  }

  const isPasswordMatched = await bcryptjs.compare(
    password as string,
    isUserExist.password as string
  );

  if (!isPasswordMatched) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Incorrect password!");
  }
  // Update last login time
  isUserExist.lastLoginAt = new Date();
  await isUserExist.save();

  const userTokens = createUserTokens(isUserExist);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: pass, ...user } = isUserExist.toObject();

  return {
    email: isUserExist.email,
    accessToken: userTokens.accessToken,
    refreshToken: userTokens.refreshToken,
    user: user,
  };
};

const changePassword = async (
  oldPassword: string,
  newPassword: string,
  decodedToken: JwtPayload
) => {
  const exitUser = await User.findById(decodedToken.userId).select("+password");

  if (!exitUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  // Check old password
  const isOldPasswordCorrect = await bcryptjs.compare(
    oldPassword,
    exitUser.password
  );

  if (!isOldPasswordCorrect) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Incorrect password");
  }

  // Check new password is not same as old password
  const isSamePassword = await bcryptjs.compare(newPassword, exitUser.password);

  if (isSamePassword) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "New password cannot be the same as old password"
    );
  }

  exitUser.password = newPassword;
  exitUser.lastLoginAt = new Date();

  await exitUser.save();

  // Generate new tokens
  const tokens = createUserTokens(exitUser);

  return tokens;
};

const sendOtp = async (email: string) => {
  const normalizedEmail = normalizeEmail(email);
  const isExitUser = await User.findOne({ email: normalizedEmail });
  if (!isExitUser) {
    throw new AppError(httpStatus.BAD_REQUEST, "User not Found!!!");
  }

  const testBypassOtp = getTestBypassOtp();
  const code = testBypassOtp ?? Math.floor(100000 + Math.random() * 900000);

  if (!testBypassOtp) {
    const EmailText = `Your Verification Code is = ${code}`;
    const EmailSubject = "Email Verification";
    await EmailSend(normalizedEmail, EmailText, EmailSubject);
  }

  await Otp.findOneAndUpdate(
    { email: normalizedEmail },
    {
      otp: code,
      isVerified: false,
      attempts: 0,
      resetTokenHash: null,
      expAt: new Date(Date.now() + 5 * 60 * 1000),
    },
    {
      new: true,
      upsert: true,
    }
  );
};

const otpVerified = async (email: string, otp: number) => {
  const normalizedEmail = normalizeEmail(email);
  // Check user
  const isExistUser = await User.findOne({ email: normalizedEmail });
  if (!isExistUser) {
    throw new AppError(httpStatus.BAD_REQUEST, "User not found!!!");
  }

  const testBypassOtp = getTestBypassOtp();
  if (testBypassOtp !== null && otp === testBypassOtp) {
    const resetToken = crypto.randomBytes(32).toString("hex");
    if (!isExistUser.isEmailVerified) {
      isExistUser.isEmailVerified = true;
      await isExistUser.save();
    }
    await Otp.findOneAndUpdate(
      { email: normalizedEmail },
      {
        otp: testBypassOtp,
        isVerified: true,
        resetTokenHash: hashResetToken(resetToken),
        attempts: 0,
        expAt: new Date(Date.now() + 10 * 60 * 1000),
      },
      { new: true, upsert: true }
    );
    return {
      verified: true,
      resetToken,
    };
  }

  const isExistOtp = await Otp.findOne({ email: normalizedEmail });
  if (!isExistOtp || isExistOtp.expAt <= new Date()) {
    throw new AppError(httpStatus.BAD_REQUEST, "OTP not found or expired!!!");
  }

  if (isExistOtp.isVerified) {
    throw new AppError(httpStatus.BAD_REQUEST, "OTP already verified!!!");
  }

  if ((isExistOtp.attempts ?? 0) >= MAX_OTP_ATTEMPTS) {
    await Otp.deleteOne({ _id: isExistOtp._id });
    throw new AppError(
      httpStatus.TOO_MANY_REQUESTS,
      "Too many failed OTP attempts. Please request a new OTP."
    );
  }

  if (isExistOtp.otp !== otp) {
    const updatedOtp = await Otp.findOneAndUpdate(
      { _id: isExistOtp._id },
      { $inc: { attempts: 1 } },
      { new: true }
    );

    if (updatedOtp && updatedOtp.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteOne({ _id: isExistOtp._id });
      throw new AppError(
        httpStatus.TOO_MANY_REQUESTS,
        "Too many failed OTP attempts. Please request a new OTP."
      );
    }

    throw new AppError(httpStatus.BAD_REQUEST, "Otp does not match!!!");
  }

  const resetToken = crypto.randomBytes(32).toString("hex");

  isExistOtp.isVerified = true;
  isExistOtp.resetTokenHash = hashResetToken(resetToken);
  isExistOtp.expAt = new Date(Date.now() + 10 * 60 * 1000);
  const result = await isExistOtp.save();

  return {
    verified: result.isVerified,
    resetToken,
  };
};


const passwordReset = async (
  email: string,
  resetToken: string,
  newPassword: string,
  confirmPassword: string
) => {
  const normalizedEmail = normalizeEmail(email);
  const isExistUser = await User.findOne({ email: normalizedEmail }).select("+password");

  if (!isExistUser) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "User not found!!!"
    );
  }

  if (newPassword !== confirmPassword) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Password does not match!!!"
    );
  }

  // Check new password is not same as old password
  const isSamePassword = await bcryptjs.compare(
    newPassword,
    isExistUser.password
  );

  if (isSamePassword) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "New password cannot be the same as the old password!!!"
    );
  }

  const resetTokenHash = hashResetToken(resetToken);

  // Atomically verify and consume one-time reset token
  const consumedOtp = await Otp.findOneAndDelete({
    email: normalizedEmail,
    resetTokenHash,
    isVerified: true,
    expAt: { $gt: new Date() },
  });

  if (!consumedOtp) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Invalid or expired reset token!!!"
    );
  }

  // Update password
  isExistUser.password = newPassword;
  await isExistUser.save();

  return null;
};

const refreshToken = async (token?: string) => {
  if (!token) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Refresh token not found");
  }

  const accessToken = await createNewAccessTokenWithRefreshToken(token);

  return {
    accessToken,
  };
};

export const AuthServices = {
  Login,
  refreshToken,
  changePassword,
  sendOtp,
  otpVerified,
  passwordReset,
};
