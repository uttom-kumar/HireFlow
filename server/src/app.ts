import "./app/interfaces";
import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import mongoose from "mongoose";
import { envVars } from "./app/config/env";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler";
import notFound from "./app/middleware/notFound";
import { router } from "./app/routes/routes";
import { DB_NAME } from "./constants";
import 'dotenv/config';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.set("trust proxy", 1);
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: [
      envVars.FRONTEND_URL,
      "http://localhost:3000",
      "http://localhost:5173",
    ],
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
