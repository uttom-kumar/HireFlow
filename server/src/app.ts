import "./app/interfaces";
import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { envVars } from "./app/config/env";
import AppError from "./app/errorHelpers/appError";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler";
import notFound from "./app/middleware/notFound";
import { router } from "./app/routes/routes";
import { DB_NAME } from "./constants";
import 'dotenv/config';

const BODY_SIZE_LIMIT = "1mb";
const DEV_LOCAL_ORIGINS = ["http://localhost:3000", "http://localhost:5173"];

const normalizeOrigin = (url: string): string => url.trim().replace(/\/+$/, "");

export const getAllowedOrigins = (
  nodeEnv: string = envVars.NODE_ENV,
  frontendUrl: string = envVars.FRONTEND_URL
): string[] => {
  const configuredOrigins = frontendUrl
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  if (nodeEnv === "production") {
    return Array.from(new Set(configuredOrigins));
  }

  return Array.from(new Set([...configuredOrigins, ...DEV_LOCAL_ORIGINS]));
};

const allowedOriginsSet = new Set(getAllowedOrigins());

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(express.json({ limit: BODY_SIZE_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: BODY_SIZE_LIMIT }));
app.use(cookieParser());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOriginsSet.has(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(new AppError(403, "Origin not allowed by CORS."));
    },
    credentials: true,
  })
);

app.use("/api/v1", router);

app.get("/health", (_req: Request, res: Response) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(isDbConnected ? 200 : 503).json({
    success: isDbConnected,
    status: isDbConnected ? "ok" : "degraded",
    dbState: isDbConnected ? "connected" : "disconnected",
    uptime: Math.floor(process.uptime()),
  });
});

app.get("/", (req: Request, res: Response) => {
  res.send(`${DB_NAME} application is running!!!`);
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;
