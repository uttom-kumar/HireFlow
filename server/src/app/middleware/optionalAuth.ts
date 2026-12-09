import { NextFunction, Request, Response } from "express";
import { JwtPayload } from "jsonwebtoken";
import { envVars } from "../config/env";
import { verifyToken } from "../utility/jwt";

export const optionalAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const accessToken =
      req.headers.authorization || req.cookies?.accessToken;

    if (accessToken) {
      const verifiedToken = verifyToken(
        accessToken,
        envVars.JWT_ACCESS_SECRET
      ) as JwtPayload;
      req.user = verifiedToken;
    }
  } catch {
    // Public route continues without user context when token is missing or invalid
  }

  next();
};
