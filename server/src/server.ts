/* eslint-disable no-console */
import { Server } from "http";
import mongoose from "mongoose";
import app from "./app";
import { envVars } from "./app/config/env";
import { closeSocket, initSocket } from "./app/config/socket";
import { seedAdmin } from "./app/utility/seedAdmin";
import { DB_NAME } from "./constants";
import dns from "node:dns";

if (envVars.DB_URI.startsWith("mongodb+srv://")) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

let server: Server;

const resolveMongoUri = (rawUri: string): string => {
  const trimmed = rawUri.trim().replace(/\/+$/, "");
  const withoutProtocol = trimmed.replace(/^mongodb(\+srv)?:\/\//, "");
  const slashIndex = withoutProtocol.indexOf("/");
  const hasDbNameInUri =
    slashIndex !== -1 &&
    withoutProtocol.slice(slashIndex + 1).split("?")[0].trim().length > 0;

  return hasDbNameInUri ? trimmed : `${trimmed}/${DB_NAME}`;
};

const startServer = async () => {
  try {
    const mongoUri = resolveMongoUri(envVars.DB_URI);

    if (envVars.NODE_ENV === "test") {
      if (
        envVars.DB_URI.includes("mongodb+srv://") ||
        !mongoUri.toLowerCase().includes("test")
      ) {
        throw new Error(
          "Safety guard: refusing to start NODE_ENV=test against a non-test or Atlas database URI."
        );
      }
    }

    await mongoose.connect(mongoUri);

    if (
      envVars.NODE_ENV === "test" &&
      !mongoose.connection.name.toLowerCase().includes("test")
    ) {
      await mongoose.disconnect();
      throw new Error(
        `Safety guard: connected database "${mongoose.connection.name}" does not contain "test".`
      );
    }

    console.log("Mongoose is connected!!!");

    await seedAdmin();

    server = app.listen(envVars.PORT, () => {
      console.log(`${DB_NAME} application is running on port ${envVars.PORT}`);
    });
    initSocket(server);
  } catch (error) {
    console.log(error);
    if (envVars.NODE_ENV === "test") {
      process.exit(1);
    }
  }
};

startServer();

const shutdownServer = (exitCode: number) => {
  void closeSocket().finally(() => {
    if (server) {
      server.close(() => {
        process.exit(exitCode);
      });
    } else {
      process.exit(exitCode);
    }
  });
};

process.on("unhandledRejection", (err) => {
  console.log("uncaught error detected.... server shutting down", err);
  shutdownServer(1);
});

process.on("uncaughtException", (err) => {
  console.log("uncaught error detected.... server shutting down", err);
  shutdownServer(1);
});

process.on("SIGTERM", () => {
  console.log("Sigterm signal received.... server shutting down");
  shutdownServer(0);
});

process.on("SIGINT", () => {
  console.log("Sigint signal received.... server shutting down");
  shutdownServer(0);
});
