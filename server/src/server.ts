/* eslint-disable no-console */
import { Server } from "http";
import mongoose from "mongoose";
import app from "./app";
import { envVars } from "./app/config/env";
import { seedAdmin } from "./app/utility/seedAdmin";
import { DB_NAME } from "./constants";
import dns from "node:dns";

if (envVars.DB_URI.startsWith("mongodb+srv://")) {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

let server: Server;

const startServer = async () => {
  try {
    await mongoose.connect(`${envVars.DB_URI}/${DB_NAME}`);
    console.log("Mongoose is connected!!!");

    await seedAdmin();

    server = app.listen(envVars.PORT, () => {
      console.log(`${DB_NAME} application is running on port ${envVars.PORT}`);
    });
  } catch (error) {
    console.log(error);
  }
};

startServer();

process.on("unhandledRejection", (err) => {
  console.log("uncaught error detected.... server shutting down", err);
  if (server) {
    server.close(() => {
      process.exit(1);
    });
  }
});

process.on("uncaughtException", (err) => {
  console.log("uncaught error detected.... server shutting down", err);
  if (server) {
    server.close(() => {
      process.exit(1);
    });
  }
});

process.on("SIGTERM", () => {
  console.log("Sigterm signal received.... server shutting down");
  if (server) {
    server.close(() => {
      process.exit(1);
    });
  }
});

process.on("SIGINT", () => {
  console.log("Sigint signal received.... server shutting down");
  if (server) {
    server.close(() => {
      process.exit(1);
    });
  }
});
