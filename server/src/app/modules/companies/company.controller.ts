import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { CompanyServices } from "./company.service";

const createCompany = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const company = await CompanyServices.createCompany(
    decodedToken.userId,
    req.body,
    req.file
  );

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Company created successfully.",
    data: company,
  });
});

const getMyCompany = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const company = await CompanyServices.getMyCompany(decodedToken.userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Company retrieved successfully.",
    data: company,
  });
});

const updateCompany = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const company = await CompanyServices.updateCompany(
    req.params.id as string,
    decodedToken.userId,
    req.body,
    req.file
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Company updated successfully.",
    data: company,
  });
});

const getCompanyBySlug = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload | undefined;
    const company = await CompanyServices.getCompanyBySlug(
      req.params.slug as string,
      decodedToken?.userId,
      decodedToken?.role
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Company retrieved successfully.",
      data: company,
    });
  }
);

const getApprovedCompanies = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const result = await CompanyServices.getApprovedCompanies(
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

export const CompanyController = {
  createCompany,
  getMyCompany,
  updateCompany,
  getCompanyBySlug,
  getApprovedCompanies,
};
