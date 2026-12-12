import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utility/ApiResponse";
import { catchAsyncHandler } from "../../utility/CatchAsyncHandler";
import { PaymentServices } from "./payment.service";

function extractCallbackField(req: Request, key: string): string | undefined {
  const bodyVal = req.body?.[key];
  if (typeof bodyVal === "string" && bodyVal.trim()) return bodyVal.trim();
  const queryVal = req.query?.[key];
  if (typeof queryVal === "string" && queryVal.trim()) return queryVal.trim();
  return undefined;
}

const getMySubscription = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await PaymentServices.getMySubscription(decodedToken.userId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Subscription details retrieved successfully.",
      data: result,
    });
  }
);

const createCheckoutSession = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const requestOrigin = `${req.protocol}://${req.get("host")}`;
    const result = await PaymentServices.createCheckoutSession(
      decodedToken.userId,
      requestOrigin
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "SSLCommerz payment session created successfully.",
      data: result,
    });
  }
);

const handleSslCommerzSuccess = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const result = await PaymentServices.handleSslCommerzSuccess({
      tran_id: extractCallbackField(req, "tran_id"),
      val_id: extractCallbackField(req, "val_id"),
    });

    res.redirect(303, result.redirectUrl);
  }
);

const handleSslCommerzFail = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const result = await PaymentServices.handleSslCommerzFailOrCancel(
      extractCallbackField(req, "tran_id"),
      "FAILED"
    );

    res.redirect(303, result.redirectUrl);
  }
);

const handleSslCommerzCancel = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const result = await PaymentServices.handleSslCommerzFailOrCancel(
      extractCallbackField(req, "tran_id"),
      "CANCELLED"
    );

    res.redirect(303, result.redirectUrl);
  }
);

const handleSslCommerzIpn = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const result = await PaymentServices.handleSslCommerzIpn({
      tran_id: extractCallbackField(req, "tran_id"),
      val_id: extractCallbackField(req, "val_id"),
    });

    res.status(httpStatus.OK).json(result);
  }
);

const cancelMySubscription = catchAsyncHandler(
  async (req: Request, res: Response) => {
    const decodedToken = req.user as JwtPayload;
    const result = await PaymentServices.cancelMySubscription(
      decodedToken.userId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Subscription cancelled successfully.",
      data: result,
    });
  }
);

export const PaymentController = {
  getMySubscription,
  createCheckoutSession,
  handleSslCommerzSuccess,
  handleSslCommerzFail,
  handleSslCommerzCancel,
  handleSslCommerzIpn,
  cancelMySubscription,
};
