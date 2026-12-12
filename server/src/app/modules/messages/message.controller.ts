import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { MessageServices } from "./message.service";

const getApplicationMessages = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await MessageServices.getApplicationMessages(
      req.params.id as string,
      decodedToken.userId,
      decodedToken.role,
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Messages retrieved successfully.",
      data: result.messages,
      meta: result.meta,
    });
  }
);

const sendApplicationMessage = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const message = await MessageServices.sendApplicationMessage(
      req.params.id as string,
      decodedToken.userId,
      decodedToken.role,
      req.body
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Message sent successfully.",
      data: message,
    });
  }
);

const markApplicationMessagesRead = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await MessageServices.markApplicationMessagesRead(
      req.params.id as string,
      decodedToken.userId,
      decodedToken.role
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Messages marked as read.",
      data: result,
    });
  }
);

export const MessageController = {
  getApplicationMessages,
  sendApplicationMessage,
  markApplicationMessagesRead,
};
