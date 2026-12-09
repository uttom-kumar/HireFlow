import httpStatus from 'http-status-codes';
import { NextFunction, Request, Response } from "express";
import { JwtPayload } from 'jsonwebtoken';
import { envVars } from '../config/env';
import AppError from '../errorHelpers/appError';
import { User } from '../modules/users/user.model';
import { verifyToken } from '../utility/jwt';
import { AccountStatus } from '../modules/users/user.interface';


export const checkAuth = (...authRoles: string[]) => async (req: Request, res: Response, next: NextFunction) => {

    try {
        const accessToken = req.headers.authorization || req.cookies.accessToken

        if (!accessToken) {
            throw new AppError(httpStatus.UNAUTHORIZED, "Token not received.")
        }

        let verifiedToken: JwtPayload;
        try {
            verifiedToken = verifyToken(accessToken, envVars.JWT_ACCESS_SECRET) as JwtPayload;
        } catch {
            throw new AppError(httpStatus.UNAUTHORIZED, "Invalid or expired token.")
        }

        const isUserExist = await User.findOne({ email: verifiedToken.email })

        if (!isUserExist) {
            throw new AppError(httpStatus.NOT_FOUND, "User does not exist! Please register.")
        }

        if (isUserExist.accountStatus === AccountStatus.INACTIVE || isUserExist.accountStatus === AccountStatus.BLOCKED) {
            throw new AppError(httpStatus.BAD_REQUEST, `User is ${isUserExist.accountStatus}`)
        }

        if (isUserExist.isDeleted) {
            throw new AppError(httpStatus.BAD_REQUEST, "User is deleted")
        }

        if (isUserExist.isBanned) {
            throw new AppError(httpStatus.FORBIDDEN, "Your account has been banned!")
        }

        if (!authRoles.includes(verifiedToken.role)) {
            throw new AppError(httpStatus.FORBIDDEN, "You are not permitted to access this route")
        }

        req.user = verifiedToken;

        next()

    } catch (error) {
        next(error)
    }
}