/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { envVars } from "../config/env";
import AppError from "../errorHelpers/appError";
import { TErrorSources } from "../interfaces/error.types";
import { handleDuplicateError } from "../errorHelpers/handleDuplicateError";
import { handleCastError } from "../errorHelpers/handleCastError";
import { handleValidationError } from "../errorHelpers/handleValidationError";
import { handleZodError } from "../errorHelpers/handleZodError";


// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const globalErrorHandler = async(err: any, req: Request, res: Response, next: NextFunction) => {

    if(envVars.NODE_ENV === "development"){
        console.log(err);
    }


    let errorSources: TErrorSources[] = [];
    let statusCode = 500;
    let message = "Something went wrong!!!"

    // Duplicate error 
    if (err.code === 11000) {
        const simplifiedError = handleDuplicateError(err)
        statusCode = simplifiedError.statusCode;
        message = simplifiedError.message
    }
    // Cast Error / Object ID error 
    else if (err.name === "CastError") {
        const simplifiedError = handleCastError(err)
        statusCode = simplifiedError.statusCode;
        message = simplifiedError.message;
    }
    // Mongoose validation error 
    else if (err.name === "ValidationError") {
        const simplifiedError = handleValidationError(err)
        statusCode = simplifiedError.statusCode;
        message = simplifiedError.message;
        errorSources = simplifiedError.errorSources as TErrorSources[];
    }
    // Zod error 
    else if (err.name === "ZodError") {
        const simplifiedError = handleZodError(err)
        statusCode = simplifiedError.statusCode;
        message = simplifiedError.message;
        errorSources = simplifiedError.errorSources as TErrorSources[];
    }
    else if (err instanceof multer.MulterError) {
        statusCode = 400;
        message =
            err.code === "LIMIT_FILE_SIZE"
                ? "File size exceeds the allowed limit."
                : err.message;
    }
    else if (err.type === "entity.too.large" || err.status === 413) {
        statusCode = 413;
        message = "Request payload exceeds the allowed size limit.";
    }
    else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON payload.";
    }
    else if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
    } else if (err instanceof Error) {
        statusCode = 500;
        message = err.message
    }

    res.status(statusCode).json({
        success: false,
        message: message,
        errorSources,
        err: envVars.NODE_ENV === "development" ? err : null,
        stack: envVars.NODE_ENV === "development" ? err.stack : null
    })
}