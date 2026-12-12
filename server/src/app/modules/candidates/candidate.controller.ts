import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { CandidateServices } from "./candidate.service";

const getMyProfile = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const profile = await CandidateServices.getMyProfile(decodedToken.userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Candidate profile retrieved successfully.",
    data: profile,
  });
});

const upsertMyProfile = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const profile = await CandidateServices.upsertMyProfile(
      decodedToken.userId,
      req.body
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Candidate profile saved successfully.",
      data: profile,
    });
  }
);

const uploadResume = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const result = await CandidateServices.uploadResume(
    decodedToken.userId,
    req.file
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Resume uploaded successfully.",
    data: result,
  });
});

const getMyResumeSignedUrl = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await CandidateServices.getMyResumeSignedUrl(
      decodedToken.userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Signed resume URL generated successfully.",
      data: result,
    });
  }
);

const getMyJobAlert = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const result = await CandidateServices.getMyJobAlert(decodedToken.userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Job alert preferences retrieved successfully.",
    data: result,
  });
});

const updateMyJobAlert = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await CandidateServices.updateMyJobAlert(
      decodedToken.userId,
      req.body
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Job alert preferences saved successfully.",
      data: result,
    });
  }
);

const deleteMyResume = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await CandidateServices.deleteMyResume(decodedToken.userId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Resume deleted successfully.",
      data: result,
    });
  }
);

export const CandidateController = {
  getMyProfile,
  upsertMyProfile,
  uploadResume,
  deleteMyResume,
  getMyResumeSignedUrl,
  getMyJobAlert,
  updateMyJobAlert,
};
