import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { AdminServices } from "./admin.service";

const getAdminCompanies = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const result = await AdminServices.getAdminCompanies(
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Companies retrieved successfully.",
      data: result.companies,
      meta: result.meta,
    });
  }
);

const verifyCompany = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const company = await AdminServices.verifyCompany(
    req.params.id as string,
    decodedToken.userId,
    req.body
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `Company ${req.body.status.toLowerCase()} successfully.`,
    data: company,
  });
});

const getAdminUsers = catchAsyncHandler(async (req: Request, res: Response) => {
  const result = await AdminServices.getAdminUsers(
    req.query as Record<string, unknown>
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Users retrieved successfully.",
    data: result.users,
    meta: result.meta,
  });
});

const updateUserStatus = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const user = await AdminServices.updateUserStatus(
      req.params.id as string,
      decodedToken.userId,
      req.body.accountStatus
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "User status updated successfully.",
      data: user,
    });
  }
);

const getAdminJobs = catchAsyncHandler(async (req: Request, res: Response) => {
  const result = await AdminServices.getAdminJobs(
    req.query as Record<string, unknown>
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Jobs retrieved successfully.",
    data: result.jobs,
    meta: result.meta,
  });
});

const moderateJob = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const job = await AdminServices.moderateJob(
    req.params.id as string,
    decodedToken.userId,
    req.body
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `Job ${req.body.moderationStatus === "HIDDEN" ? "hidden" : "restored"} successfully.`,
    data: job,
  });
});

const getAuditLogs = catchAsyncHandler(async (req: Request, res: Response) => {
  const result = await AdminServices.getAuditLogs(
    req.query as Record<string, unknown>
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Audit logs retrieved successfully.",
    data: result.logs,
    meta: result.meta,
  });
});

export const AdminController = {
  getAdminCompanies,
  verifyCompany,
  getAdminUsers,
  updateUserStatus,
  getAdminJobs,
  moderateJob,
  getAuditLogs,
};
