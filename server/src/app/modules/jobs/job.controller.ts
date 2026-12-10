import crypto from "node:crypto";
import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { DEVICE_COOKIE_NAME, setDeviceCookie } from "../../utility/setCookie";
import { JobServices } from "./job.service";

const createJob = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const job = await JobServices.createJob(decodedToken.userId, req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Job created as draft successfully.",
    data: job,
  });
});

const getMyCompanyJobs = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await JobServices.getMyCompanyJobs(
      decodedToken.userId,
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Company jobs retrieved successfully.",
      data: result.jobs,
      meta: result.meta,
    });
  }
);

const getPublicJobs = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload | undefined;
  const result = await JobServices.getPublicJobs(
    req.query as Record<string, unknown>,
    decodedToken?.userId,
    decodedToken?.role
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Jobs retrieved successfully.",
    data: result.jobs,
    meta: result.meta,
  });
});

const DEVICE_ID_REGEX = /^[0-9a-f-]{16,64}$/i;

const getJobById = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload | undefined;
  const rawDeviceId = req.cookies?.[DEVICE_COOKIE_NAME];
  const hasValidDeviceCookie =
    typeof rawDeviceId === "string" && DEVICE_ID_REGEX.test(rawDeviceId.trim());

  const deviceId = hasValidDeviceCookie
    ? rawDeviceId.trim()
    : crypto.randomUUID();

  if (!hasValidDeviceCookie) {
    setDeviceCookie(res, deviceId);
  }

  const job = await JobServices.getJobById(
    req.params.id as string,
    decodedToken?.userId,
    `device:${deviceId}`,
    decodedToken?.role
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Job retrieved successfully.",
    data: job,
  });
});

const updateJob = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const job = await JobServices.updateJob(
    req.params.id as string,
    decodedToken.userId,
    req.body
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Job updated successfully.",
    data: job,
  });
});

const updateJobStatus = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const job = await JobServices.updateJobStatus(
      req.params.id as string,
      decodedToken.userId,
      req.body.status
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: `Job ${req.body.status.toLowerCase()} successfully.`,
      data: job,
    });
  }
);

const deleteJob = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  await JobServices.deleteJob(req.params.id as string, decodedToken.userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Job deleted successfully.",
    data: null,
  });
});

const getJobMatch = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const match = await JobServices.getJobMatch(
    req.params.id as string,
    decodedToken.userId
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: match.message || "Match score calculated successfully.",
    data: match,
  });
});

export const JobController = {
  createJob,
  getMyCompanyJobs,
  getPublicJobs,
  getJobById,
  getJobMatch,
  updateJob,
  updateJobStatus,
  deleteJob,
};
