import fs from "node:fs";
import path from "node:path";

export function makeUniqueSuffix(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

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

export async function createIsolatedCandidate(apiUrl: string): Promise<{
  email: string;
  username: string;
  password: string;
  cookie: string;
}> {
  const suffix = makeUniqueSuffix();
  const email = `cand_${suffix}@test.local`;
  const username = `cand_${suffix}`;
  const password = "CandidatePass123!";

  const regRes = await fetch(`${apiUrl}/user/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: `Candidate ${suffix}`,
      username,
      email,
      password,
      role: "CANDIDATE",
    }),
  });

  if (regRes.status !== 201) {
    throw new Error(
      `Failed to register test candidate (${regRes.status}): ${await regRes.text()}`
    );
  }

  const loginRes = await fetch(`${apiUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const cookie = extractCookieHeader(loginRes);
  if (loginRes.status !== 200 || !cookie) {
    throw new Error(
      `Failed to login test candidate (${loginRes.status}): ${await loginRes.text()}`
    );
  }

  return { email, username, password, cookie };
}

export async function uploadCandidateSampleCv(
  apiUrl: string,
  candidateCookie: string
): Promise<void> {
  const cvPath = path.resolve(__dirname, "..", "fixtures", "sample-cv.pdf");
  const pdfBuffer = fs.readFileSync(cvPath);

  const formData = new FormData();
  formData.append(
    "resume",
    new Blob([pdfBuffer], { type: "application/pdf" }),
    "sample-cv.pdf"
  );

  const uploadRes = await fetch(`${apiUrl}/candidate/resume`, {
    method: "POST",
    headers: { Cookie: candidateCookie },
    body: formData,
  });

  if (uploadRes.status !== 200) {
    throw new Error(
      `Failed to upload test CV (${uploadRes.status}): ${await uploadRes.text()}`
    );
  }
}

export async function findSeededJobId(
  apiUrl: string,
  jobTitle: string
): Promise<string> {
  const res = await fetch(
    `${apiUrl}/jobs?search=${encodeURIComponent(jobTitle)}&limit=10`
  );
  const body = (await res.json()) as {
    data?: Array<{ _id: string; title: string }>;
  };

  const match = body.data?.find((item) => item.title === jobTitle);
  if (!match?._id) {
    throw new Error(
      `Seeded job "${jobTitle}" not found via ${apiUrl}/jobs. Did e2e seed run against the same DB?`
    );
  }
  return match._id;
}
