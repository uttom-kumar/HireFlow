import httpStatus from 'http-status-codes';

import { envVars } from "../config/env";
import AppError from "../errorHelpers/appError";
import { generateToken, verifyToken } from "./jwt";
import { JwtPayload } from 'jsonwebtoken';
import { AccountStatus, IUser } from '../modules/users/user.interface';
import { User } from '../modules/users/user.model';

export const createUserTokens = (user: Partial<IUser>) => {

    const tokenPayload = {
        userId: user._id,
        email: user.email,
        role: user.role
    }
    const accessToken = generateToken(tokenPayload, envVars.JWT_ACCESS_SECRET, envVars.JWT_ACCESS_EXPIRES)
    const refreshToken = generateToken(tokenPayload, envVars.JWT_REFRESH_SECRET, envVars.JWT_REFRESH_EXPIRES)
    return {
        accessToken,
        refreshToken
    }
}

export const createNewAccessTokenWithRefreshToken = async (refreshToken: string) => {
    let verifiedRefreshToken: JwtPayload;
    try {
        verifiedRefreshToken = verifyToken(refreshToken, envVars.JWT_REFRESH_SECRET) as JwtPayload;
    } catch {
        throw new AppError(httpStatus.UNAUTHORIZED, "Invalid or expired refresh token");
    }

    const isUserExist = await User.findOne({ email: verifiedRefreshToken.email })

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

    const tokenPayload = {
        userId: isUserExist._id,
        email: isUserExist.email,
        role: isUserExist.role
    }
    const accessToken = generateToken(tokenPayload, envVars.JWT_ACCESS_SECRET, envVars.JWT_ACCESS_EXPIRES)
    return accessToken;
}