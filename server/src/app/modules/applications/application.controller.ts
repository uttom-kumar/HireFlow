import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { ApplicationServices } from "./application.service";

const applyToJob = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const application = await ApplicationServices.applyToJob(
    req.params.id as string,
    decodedToken.userId,
    req.body
  );

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Application submitted successfully.",
    data: application,
  });
});

const getMyApplications = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await ApplicationServices.getMyApplications(
      decodedToken.userId,
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Applications retrieved successfully.",
      data: result.applications,
      meta: result.meta,
    });
  }
);

const withdrawApplication = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const application = await ApplicationServices.withdrawApplication(
      req.params.id as string,
      decodedToken.userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Application withdrawn successfully.",
      data: application,
    });
  }
);

const getJobApplications = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await ApplicationServices.getJobApplications(
      req.params.id as string,
      decodedToken.userId,
      req.query as Record<string, unknown>
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Job applications retrieved successfully.",
      data: result.applications,
      meta: result.meta,
    });
  }
);

const getApplicationById = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const application = await ApplicationServices.getApplicationById(
      req.params.id as string,
      decodedToken.userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Application details retrieved successfully.",
      data: application,
    });
  }
);

const updateApplicationStage = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const application = await ApplicationServices.updateApplicationStage(
      req.params.id as string,
      decodedToken.userId,
      req.body
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Application stage updated successfully.",
      data: application,
    });
  }
);

const addApplicationNote = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const application = await ApplicationServices.addApplicationNote(
      req.params.id as string,
      decodedToken.userId,
      req.body.text
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Note added successfully.",
      data: application,
    });
  }
);

const getApplicationResumeSignedUrl = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await ApplicationServices.getApplicationResumeSignedUrl(
      req.params.id as string,
      decodedToken.userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Signed application resume URL generated successfully.",
      data: result,
    });
  }
);

const getSavedJobs = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const result = await ApplicationServices.getSavedJobs(
    decodedToken.userId,
    req.query as Record<string, unknown>
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Saved jobs retrieved successfully.",
    data: result.savedJobs,
    meta: result.meta,
  });
});

const saveJob = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const savedJob = await ApplicationServices.saveJob(
    decodedToken.userId,
    req.params.jobId as string
  );

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Job saved successfully.",
    data: savedJob,
  });
});

const unsaveJob = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  await ApplicationServices.unsaveJob(
    decodedToken.userId,
    req.params.jobId as string
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Job removed from saved list.",
    data: null,
  });
});

export const ApplicationController = {
  applyToJob,
  getMyApplications,
  withdrawApplication,
  getJobApplications,
  getApplicationById,
  updateApplicationStage,
  addApplicationNote,
  getApplicationResumeSignedUrl,
  getSavedJobs,
  saveJob,
  unsaveJob,
};
