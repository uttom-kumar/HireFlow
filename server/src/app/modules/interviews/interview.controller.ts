import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { InterviewServices } from "./interview.service";

const scheduleInterview = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const interview = await InterviewServices.scheduleInterview(
      req.params.id as string,
      decodedToken.userId,
      req.body
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Interview scheduled successfully.",
      data: interview,
    });
  }
);

const getApplicationInterviews = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const interviews = await InterviewServices.getApplicationInterviews(
      req.params.id as string,
      decodedToken.userId,
      decodedToken.role
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Interviews retrieved successfully.",
      data: interviews,
    });
  }
);

const getMyInterviews = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const interviews = await InterviewServices.getMyInterviews(
      decodedToken.userId,
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "My interviews retrieved successfully.",
      data: interviews,
    });
  }
);

const rescheduleInterview = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const interview = await InterviewServices.rescheduleInterview(
      req.params.id as string,
      decodedToken.userId,
      req.body
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Interview rescheduled successfully.",
      data: interview,
    });
  }
);

const updateInterviewStatus = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const interview = await InterviewServices.updateInterviewStatus(
      req.params.id as string,
      decodedToken.userId,
      req.body
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: `Interview marked as ${req.body.status}.`,
      data: interview,
    });
  }
);

export const InterviewController = {
  scheduleInterview,
  getApplicationInterviews,
  getMyInterviews,
  rescheduleInterview,
  updateInterviewStatus,
};
