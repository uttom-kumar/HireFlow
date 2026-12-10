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

const getCompanyMembers = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const members = await CompanyServices.getCompanyMembers(decodedToken.userId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Team members retrieved successfully.",
      data: members,
    });
  }
);

const inviteMember = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  const membership = await CompanyServices.inviteMember(
    req.params.id as string,
    decodedToken.userId,
    req.body
  );

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Team invitation sent successfully.",
    data: membership,
  });
});

const removeMember = catchAsyncHandler(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  await CompanyServices.removeMember(
    req.params.id as string,
    req.params.memberId as string,
    decodedToken.userId
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Team member removed successfully.",
    data: null,
  });
});

const getMyInvitations = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const invitations = await CompanyServices.getMyInvitations(
      decodedToken.userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Invitations retrieved successfully.",
      data: invitations,
    });
  }
);

const respondToInvitation = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await CompanyServices.respondToInvitation(
      req.params.id as string,
      decodedToken.userId,
      req.body.action
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message:
        req.body.action === "ACCEPT"
          ? "Invitation accepted successfully."
          : "Invitation declined.",
      data: result,
    });
  }
);

export const CompanyController = {
  createCompany,
  getMyCompany,
  updateCompany,
  getCompanyBySlug,
  getApprovedCompanies,
  getCompanyMembers,
  inviteMember,
  removeMember,
  getMyInvitations,
  respondToInvitation,
};
