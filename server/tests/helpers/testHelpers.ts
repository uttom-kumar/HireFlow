import request from "supertest";
import app from "../../src/app";
import { AccountStatus, Role } from "../../src/app/modules/users/user.interface";
import { User } from "../../src/app/modules/users/user.model";

let userCounter = 0;

export async function registerAndLogin(
  role: "CANDIDATE" | "EMPLOYER",
  overrides?: { name?: string; username?: string; email?: string; password?: string }
) {
  userCounter += 1;
  const suffix = `${Date.now()}_${userCounter}`;
  const email = overrides?.email ?? `${role.toLowerCase()}_${suffix}@test.com`;
  const password = overrides?.password ?? "Password123!";
  const username = overrides?.username ?? `${role.toLowerCase()}_${suffix}`;
  const name = overrides?.name ?? `${role} User ${userCounter}`;

  const regRes = await request(app).post("/api/v1/user/register").send({
    name,
    username,
    email,
    password,
    role,
  });

  if (regRes.status !== 201) {
    throw new Error(
      `registerAndLogin register failed (${regRes.status}): ${JSON.stringify(regRes.body)}`
    );
  }

  const agent = request.agent(app);
  const loginRes = await agent.post("/api/v1/auth/login").send({
    email,
    password,
  });

  if (loginRes.status !== 200) {
    throw new Error(
      `registerAndLogin login failed (${loginRes.status}): ${JSON.stringify(loginRes.body)}`
    );
  }

  return {
    agent,
    user: loginRes.body.data.user,
    email,
    password,
  };
}

export async function createSuperAdminAgent() {
  userCounter += 1;
  const email = `superadmin_${Date.now()}_${userCounter}@test.com`;
  const password = "AdminPassword123!";

  await User.create({
    name: "Super Admin",
    username: `superadmin_${Date.now()}_${userCounter}`,
    email,
    password,
    role: Role.SUPER_ADMIN,
    accountStatus: AccountStatus.ACTIVE,
    isEmailVerified: true,
  });

  const agent = request.agent(app);
  const loginRes = await agent.post("/api/v1/auth/login").send({
    email,
    password,
  });

  if (loginRes.status !== 200) {
    throw new Error(
      `createSuperAdminAgent login failed (${loginRes.status}): ${JSON.stringify(loginRes.body)}`
    );
  }

  return { agent, user: loginRes.body.data.user };
}

export async function createApprovedCompany(
  ownerAgent: ReturnType<typeof request.agent>,
  adminAgent: ReturnType<typeof request.agent>,
  overrides?: { name?: string }
) {
  userCounter += 1;
  const companyRes = await ownerAgent.post("/api/v1/companies").send({
    name: overrides?.name ?? `Test Company ${userCounter}`,
    industry: "Software",
    location: "Dhaka",
    about: "Building modern hiring tools.",
  });

  if (companyRes.status !== 201) {
    throw new Error(
      `createApprovedCompany create failed (${companyRes.status}): ${JSON.stringify(companyRes.body)}`
    );
  }

  const company = companyRes.body.data;
  const verifyRes = await adminAgent
    .patch(`/api/v1/admin/companies/${company._id}/verify`)
    .send({ status: "APPROVED" });

  if (verifyRes.status !== 200) {
    throw new Error(
      `createApprovedCompany verify failed (${verifyRes.status}): ${JSON.stringify(verifyRes.body)}`
    );
  }

  return verifyRes.body.data;
}

export async function createAndPublishJob(
  employerAgent: ReturnType<typeof request.agent>,
  overrides?: { title?: string }
) {
  const futureDeadline = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const createRes = await employerAgent.post("/api/v1/jobs").send({
    title: overrides?.title ?? "Backend TypeScript Engineer",
    description:
      "We are looking for a strong backend engineer experienced in Node.js, Express, and MongoDB.",
    skills: ["TypeScript", "Node.js", "MongoDB"],
    type: "FULL_TIME",
    workMode: "REMOTE",
    location: "Dhaka",
    salary: { min: 60000, max: 100000, currency: "BDT", hidden: false },
    experienceLevel: "Mid-level",
    openings: 2,
    deadline: futureDeadline,
  });

  if (createRes.status !== 201) {
    throw new Error(
      `createAndPublishJob create failed (${createRes.status}): ${JSON.stringify(createRes.body)}`
    );
  }

  const job = createRes.body.data;
  const publishRes = await employerAgent
    .patch(`/api/v1/jobs/${job._id}/status`)
    .send({ status: "PUBLISHED" });

  if (publishRes.status !== 200) {
    throw new Error(
      `createAndPublishJob publish failed (${publishRes.status}): ${JSON.stringify(publishRes.body)}`
    );
  }

  return publishRes.body.data;
}

export async function uploadCandidateResume(
  candidateAgent: ReturnType<typeof request.agent>
) {
  const pdfBuffer = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF",
    "ascii"
  );

  const res = await candidateAgent
    .post("/api/v1/candidate/resume")
    .attach("resume", pdfBuffer, {
      filename: "candidate-cv.pdf",
      contentType: "application/pdf",
    });

  if (res.status !== 200) {
    throw new Error(
      `uploadCandidateResume failed (${res.status}): ${JSON.stringify(res.body)}`
    );
  }

  return res.body.data;
}
