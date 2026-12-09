import { NextFunction, Request, Response } from "express";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { AuthServices } from "./auth.services";
import { clearAuthCookie, setAuthCookie } from "../../utility/setCookie";
import { sendResponse } from "../../utility/ApiResponse";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";

const Login = catchAsyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const loginInfo = await AuthServices.Login(req.body);

    const userTokens = {
      accessToken: loginInfo.accessToken,
      refreshToken: loginInfo.refreshToken,
    };

    setAuthCookie(res, userTokens);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Login Successfully",
      data: loginInfo,
    });
  }
);

const Logout = catchAsyncHandler(async (req: Request, res: Response) => {
  clearAuthCookie(res);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Logout Successfully",
    data: null,
  });
});

const refreshToken = catchAsyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  const result = await AuthServices.refreshToken(token);

  setAuthCookie(res, { accessToken: result.accessToken });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "New access token retrieved successfully",
    data: result,
  });
});

const changePassword = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const { oldPassword, newPassword } = req.body;
    const decodedToken = req.user;
    const tokens = await AuthServices.changePassword(
      oldPassword,
      newPassword,
      decodedToken as JwtPayload
    );
    setAuthCookie(res, tokens);
    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Password Change Successfully",
      data: null,
    });
  }
);

const sendOtp = catchAsyncHandler(async (req: Request, res: Response) => {
  await AuthServices.sendOtp(req.body.email);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Otp send Successfully",
    data: null,
  });
});

const otpVerified = catchAsyncHandler(async (req: Request, res: Response) => {
  const { email, otp } = req.body;
  const data = await AuthServices.otpVerified(email, otp);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Otp varified Successfully",
    data: data,
  });
});

const passwordReset = catchAsyncHandler(async (req:Request, res:Response) => {
  const {email, resetToken, newPassword, confirmPassword} = req.body;
  const data = await AuthServices.passwordReset(email, resetToken, newPassword, confirmPassword);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Password Reset Successfully",
    data: data,
  });
})

export const AuthController = {
  Login,
  Logout,
  refreshToken,
  changePassword,
  sendOtp,
  otpVerified,
  passwordReset
};
