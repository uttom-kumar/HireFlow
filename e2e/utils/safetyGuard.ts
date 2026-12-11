import dotenv from "dotenv";
import path from "node:path";

export interface E2EConfig {
  baseUrl: string;
  apiUrl: string;
  dbUri: string;
  testOtp: string;
  employerEmail: string;
  employerPassword: string;
  jobTitle: string;
}

let envLoaded = false;

export function loadE2EEnv(): E2EConfig {
  if (!envLoaded) {
    dotenv.config({ path: path.resolve(__dirname, "..", ".env.e2e") });
    dotenv.config({ path: path.resolve(__dirname, "..", ".env.e2e.example") });
    envLoaded = true;
  }

  const baseUrl = (process.env.E2E_BASE_URL || "http://localhost:3000")
    .trim()
    .replace(/\/+$/, "");
  const apiUrl = (process.env.E2E_API_URL || "http://localhost:5000/api/v1")
    .trim()
    .replace(/\/+$/, "");
  const dbUri = (process.env.E2E_DB_URI || "").trim();
  const testOtp = (process.env.E2E_TEST_OTP || "123456").trim();
  const employerEmail = (
    process.env.E2E_EMPLOYER_EMAIL || "e2e-employer@test.local"
  )
    .trim()
    .toLowerCase();
  const employerPassword =
    process.env.E2E_EMPLOYER_PASSWORD || "E2eEmployerPass123!";
  const jobTitle =
    process.env.E2E_JOB_TITLE || "E2E Fullstack TypeScript Engineer";

  return {
    baseUrl,
    apiUrl,
    dbUri,
    testOtp,
    employerEmail,
    employerPassword,
    jobTitle,
  };
}

function isLocalHostname(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "client" ||
      parsed.hostname === "server"
    );
  } catch {
    return false;
  }
}

export function assertSafeTestEnvironment(): E2EConfig {
  const config = loadE2EEnv();

  if (!config.dbUri) {
    throw new Error(
      "ABORT: E2E_DB_URI is not set. Refusing to run E2E without an explicit test MongoDB URI."
    );
  }

  if (config.dbUri.includes("mongodb+srv://")) {
    throw new Error(
      "ABORT: Refusing to run E2E against a MongoDB Atlas (mongodb+srv://) URI."
    );
  }

  if (!config.dbUri.toLowerCase().includes("test")) {
    throw new Error(
      `ABORT: E2E_DB_URI ("${config.dbUri}") must contain "test" in the URI/database name to protect non-test data.`
    );
  }

  if (!isLocalHostname(config.baseUrl) || !isLocalHostname(config.apiUrl)) {
    throw new Error(
      `ABORT: Refusing to run E2E against non-local URLs (baseUrl=${config.baseUrl}, apiUrl=${config.apiUrl}).`
    );
  }

  return config;
}
