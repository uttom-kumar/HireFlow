import httpStatus from "http-status-codes";
import { NextFunction, Request, Response } from "express";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { UserServices } from "./user.service";
import { sendResponse } from "../../utility/ApiResponse";
import { JwtPayload } from "jsonwebtoken";

const createUser = catchAsyncHandler(async (req: Request, res: Response) => {
  const user = await UserServices.createUserService(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "User Created Successfully",
    data: user,
  });
});

const getMe = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const user = await UserServices.getMeService(decodedToken.userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User Read Successfully",
    data: user,
  });
});

const updateProfile = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const payload = req.body;

  const files = req.files as {
    avatar?: Express.Multer.File[];
    coverImage?: Express.Multer.File[];
  };

  const avatar = files?.avatar?.[0];
  const coverImage = files?.coverImage?.[0];

  const user = await UserServices.updateProfile(
    payload,
    decodedToken.userId,
    avatar,
    coverImage
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User profile updated successfully",
    data: user,
  });
});

const deleteAvatar = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const user = await UserServices.deleteAvatar(decodedToken.userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Profile image deleted successfully",
    data: user,
  });
});

export const UserController = {
  createUser,
  getMe,
  updateProfile,
  deleteAvatar,
};
