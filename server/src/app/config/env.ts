import dotenv from "dotenv";
dotenv.config();

interface EnvConfig {
  PORT: number;
  DB_URI: string;
  NODE_ENV: "production" | "development" | "test";
  FRONTEND_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_EXPIRES: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES: string;
  CLOUDINARY: {
    CLOUDINARY_CLOUD_NAME: string;
    CLOUDINARY_API_KEY: string;
    CLOUDINARY_API_SECRET: string;
  };
  EMAIL_HOST: string;
  EMAIL_PASS: string;
  EMAIL_PORT: string;
  EMAIL_SECURITY: string;
  EMAIL_USER: string;

  SUPER_ADMIN_EMAIL?: string;
  SUPER_ADMIN_PASSWORD?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  SSLCOMMERZ_STORE_ID?: string;
  SSLCOMMERZ_STORE_PASSWD?: string;
  SSLCOMMERZ_IS_LIVE?: string;
  BACKEND_URL?: string;
}

const loadEnvVariables = (): EnvConfig => {
  const requiredEnvVariables: string[] = [
    "PORT",
    "DB_URI",
    "NODE_ENV",
    "FRONTEND_URL",
    "JWT_ACCESS_SECRET",
    "JWT_ACCESS_EXPIRES",
    "JWT_REFRESH_SECRET",
    "JWT_REFRESH_EXPIRES",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
    "EMAIL_HOST",
    "EMAIL_PASS",
    "EMAIL_PORT",
    "EMAIL_SECURITY",
    "EMAIL_USER",
    "SUPER_ADMIN_EMAIL",
    "SUPER_ADMIN_PASSWORD",
  ];

  requiredEnvVariables.forEach((key) => {
    if (!process.env[key]) {
      throw new Error(`Missing require environment variable ${key}`);
    }
  });

  return {
    PORT: parseInt(process.env.PORT as string),
    DB_URI: process.env.DB_URI as string,
    NODE_ENV: process.env.NODE_ENV as "production" | "development" | "test",
    FRONTEND_URL: process.env.FRONTEND_URL as string,
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET as string,
    JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES as string,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET as string,
    JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES as string,
    CLOUDINARY: {
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME as string,
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY as string,
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET as string,
    },
    EMAIL_HOST: process.env.EMAIL_HOST as string,
    EMAIL_PASS: process.env.EMAIL_PASS as string,
    EMAIL_PORT: process.env.EMAIL_PORT as string,
    EMAIL_SECURITY: process.env.EMAIL_SECURITY as string,
    EMAIL_USER: process.env.EMAIL_USER as string,

    SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD as string,
    SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL as string,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY?.trim() || undefined,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY?.trim() || undefined,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT?.trim() || undefined,
    SSLCOMMERZ_STORE_ID: process.env.SSLCOMMERZ_STORE_ID?.trim() || undefined,
    SSLCOMMERZ_STORE_PASSWD:
      process.env.SSLCOMMERZ_STORE_PASSWD?.trim() || undefined,
    SSLCOMMERZ_IS_LIVE: process.env.SSLCOMMERZ_IS_LIVE?.trim() || undefined,
    BACKEND_URL: process.env.BACKEND_URL?.trim() || undefined,

  };
};
export const envVars = loadEnvVariables();
