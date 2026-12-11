import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { AnalyticsServices } from "./analytics.service";

const getEmployerAnalytics = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const analytics = await AnalyticsServices.getEmployerAnalytics(
      decodedToken.userId,
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employer analytics retrieved successfully.",
      data: analytics,
    });
  }
);

const getAdminOverviewAnalytics = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const analytics = await AnalyticsServices.getAdminOverviewAnalytics(
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Admin overview analytics retrieved successfully.",
      data: analytics,
    });
  }
);

export const AnalyticsController = {
  getEmployerAnalytics,
  getAdminOverviewAnalytics,
};
