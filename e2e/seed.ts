import mongoose from "mongoose";
import { assertSafeTestEnvironment } from "./utils/safetyGuard";

function extractCookieHeader(res: Response): string {
  const getSetCookie = (
    res.headers as unknown as { getSetCookie?: () => string[] }
  ).getSetCookie;
  const cookies = typeof getSetCookie === "function" ? getSetCookie.call(res.headers) : [];
  if (cookies.length > 0) {
    return cookies.map((c) => c.split(";")[0]).join("; ");
  }
  const single = res.headers.get("set-cookie");
  return single ? single.split(";")[0] : "";
}

async function apiJson<T = unknown>(
  url: string,
  init: RequestInit = {}
): Promise<{ status: number; body: T; cookie: string }> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

  const body = (await res.json().catch(() => ({}))) as T;
  return {
    status: res.status,
    body,
    cookie: extractCookieHeader(res),
  };
}

export async function seedE2EData(): Promise<{
  companyId: string;
  jobId: string;
  jobTitle: string;
}> {
  const config = assertSafeTestEnvironment();

  try {
    const healthRes = await fetch(`${config.apiUrl.replace(/\/api\/v1$/, "")}/health`);
    if (!healthRes.ok) {
      throw new Error(`Healthcheck returned status ${healthRes.status}`);
    }
  } catch (err) {
    throw new Error(
      `E2E backend must be running in NODE_ENV=test at ${config.apiUrl} before seeding. Original error: ${String(err)}`
    );
  }

  await mongoose.connect(config.dbUri);

  try {
    const dbName = mongoose.connection.name;
    if (!dbName.toLowerCase().includes("test")) {
      throw new Error(
        `ABORT: Connected DB "${dbName}" does not contain "test".`
      );
    }

    // 1. Ensure E2E employer account exists
    const regRes = await apiJson<{
      data?: { _id?: string };
      message?: string;
    }>(`${config.apiUrl}/user/register`, {
      method: "POST",
      body: JSON.stringify({
        name: "E2E Hiring Manager",
        username: "e2e_employer",
        email: config.employerEmail,
        password: config.employerPassword,
        role: "EMPLOYER",
      }),
    });

    if (regRes.status !== 201 && regRes.status !== 400) {
      throw new Error(
        `Failed to register E2E employer (${regRes.status}): ${JSON.stringify(regRes.body)}`
      );
    }

    // Ensure verified in DB even if user already existed
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("MongoDB handle unavailable after connect.");
    }
    await db
      .collection("users")
      .updateOne(
        { email: config.employerEmail },
        { $set: { isEmailVerified: true, accountStatus: "ACTIVE" } }
      );

    // 2. Login employer
    const loginRes = await apiJson<{ data?: { user?: { _id: string } } }>(
      `${config.apiUrl}/auth/login`,
      {
        method: "POST",
        body: JSON.stringify({
          email: config.employerEmail,
          password: config.employerPassword,
        }),
      }
    );

    if (loginRes.status !== 200 || !loginRes.cookie) {
      throw new Error(
        `Failed to login E2E employer (${loginRes.status}): ${JSON.stringify(loginRes.body)}`
      );
    }

    const employerCookie = loginRes.cookie;

    // 3. Ensure approved company exists
    let companyId = "";
    const myCompanyRes = await apiJson<{
      data?: { _id: string; verifyStatus: string };
    }>(`${config.apiUrl}/companies/me`, {
      method: "GET",
      headers: { Cookie: employerCookie },
    });

    if (myCompanyRes.status === 200 && myCompanyRes.body.data?._id) {
      companyId = myCompanyRes.body.data._id;
    } else {
      const createCompanyRes = await apiJson<{ data?: { _id: string } }>(
        `${config.apiUrl}/companies`,
        {
          method: "POST",
          headers: { Cookie: employerCookie },
          body: JSON.stringify({
            name: "E2E Acme Software",
            industry: "Technology",
            location: "Dhaka, Bangladesh",
            about: "Automated Playwright E2E test company profile.",
          }),
        }
      );

      if (
        createCompanyRes.status !== 201 ||
        !createCompanyRes.body.data?._id
      ) {
        throw new Error(
          `Failed to create E2E company (${createCompanyRes.status}): ${JSON.stringify(createCompanyRes.body)}`
        );
      }
      companyId = createCompanyRes.body.data._id;
    }

    await db.collection("companies").updateOne(
      { _id: new mongoose.Types.ObjectId(companyId) },
      { $set: { verifyStatus: "APPROVED", rejectReason: "" } }
    );

    // 4. Ensure published future-deadline job exists
    const jobsListRes = await apiJson<{
      data?: Array<{
        _id: string;
        title: string;
        status: string;
        deadline: string;
      }>;
    }>(`${config.apiUrl}/jobs/company/me?limit=50`, {
      method: "GET",
      headers: { Cookie: employerCookie },
    });

    const existingJob = jobsListRes.body.data?.find(
      (j) =>
        j.title === config.jobTitle &&
        j.status === "PUBLISHED" &&
        new Date(j.deadline).getTime() > Date.now() + 24 * 60 * 60 * 1000
    );

    let jobId = existingJob?._id ?? "";

    if (!jobId) {
      const futureDeadline = new Date(
        Date.now() + 14 * 24 * 60 * 60 * 1000
      ).toISOString();

      const createJobRes = await apiJson<{ data?: { _id: string } }>(
        `${config.apiUrl}/jobs`,
        {
          method: "POST",
          headers: { Cookie: employerCookie },
          body: JSON.stringify({
            title: config.jobTitle,
            description:
              "Automated E2E test role building scalable TypeScript, React, and Node.js applications for HireFlow.",
            skills: ["typescript", "react", "node.js"],
            type: "FULL_TIME",
            workMode: "REMOTE",
            location: "Dhaka",
            salary: { min: 80000, max: 140000, currency: "BDT", hidden: false },
            experienceLevel: "Mid-Level (2-4 years)",
            openings: 3,
            deadline: futureDeadline,
          }),
        }
      );

      if (createJobRes.status !== 201 || !createJobRes.body.data?._id) {
        throw new Error(
          `Failed to create E2E job (${createJobRes.status}): ${JSON.stringify(createJobRes.body)}`
        );
      }

      jobId = createJobRes.body.data._id;

      const publishRes = await apiJson(`${config.apiUrl}/jobs/${jobId}/status`, {
        method: "PATCH",
        headers: { Cookie: employerCookie },
        body: JSON.stringify({ status: "PUBLISHED" }),
      });

      if (publishRes.status !== 200) {
        throw new Error(
          `Failed to publish E2E job (${publishRes.status}): ${JSON.stringify(publishRes.body)}`
        );
      }
    }

    return {
      companyId,
      jobId,
      jobTitle: config.jobTitle,
    };
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedE2EData()
    .then((result) => {
      console.log("E2E seed completed:", result);
      process.exit(0);
    })
    .catch((err) => {
      console.error("E2E seed failed:", err);
      process.exit(1);
    });
}
