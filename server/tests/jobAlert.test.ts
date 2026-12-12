import { JobType, WorkMode } from "../src/app/modules/jobs/job.interface";
import {
  buildJobAlertEmailHtml,
  doesJobMatchAlert,
} from "../src/app/modules/jobs/jobAlert.utils";
import { AccountStatus } from "../src/app/modules/users/user.interface";
import { User } from "../src/app/modules/users/user.model";
import { sendHtmlEmail } from "../src/app/utility/EmailSend";
import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
} from "./helpers/testHelpers";

jest.mock("../src/app/utility/EmailSend", () => {
  const actual = jest.requireActual("../src/app/utility/EmailSend");
  return {
    ...actual,
    sendHtmlEmail: jest.fn().mockResolvedValue({ messageId: "mock-id" }),
  };
});

const mockedSendHtmlEmail = sendHtmlEmail as jest.MockedFunction<
  typeof sendHtmlEmail
>;

describe("Job Alert Matching Unit Tests", () => {
  const baseJob = {
    title: "Senior Frontend Engineer",
    skills: ["React.js", "TypeScript", "Tailwind CSS"],
    type: JobType.FULL_TIME,
    workMode: WorkMode.REMOTE,
    location: "Dhaka, Bangladesh",
    salary: { min: 100000, max: 150000, currency: "BDT", hidden: false },
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  };

  it("returns matched: false when alerts are disabled", () => {
    const result = doesJobMatchAlert(baseJob, {
      skills: ["react"],
      jobAlert: { enabled: false },
    });
    expect(result).toEqual({ matched: false, matchedSkills: [] });
  });

  it("matches normalized skill aliases and falls back to profile skills", () => {
    const result = doesJobMatchAlert(baseJob, {
      skills: ["reactjs", "mongodb"],
      jobAlert: {
        enabled: true,
        skills: [],
        workModes: [WorkMode.REMOTE],
        jobTypes: [JobType.FULL_TIME],
        location: "dhaka",
        minSalary: 120000,
      },
    });
    expect(result.matched).toBe(true);
    expect(result.matchedSkills).toEqual(["React.js"]);
  });

  it("rejects jobs that fail workMode, location, or minSalary filters", () => {
    expect(
      doesJobMatchAlert(baseJob, {
        skills: ["react"],
        jobAlert: { enabled: true, workModes: [WorkMode.ONSITE] },
      }).matched
    ).toBe(false);

    expect(
      doesJobMatchAlert(baseJob, {
        skills: ["react"],
        jobAlert: { enabled: true, location: "Chattogram" },
      }).matched
    ).toBe(false);

    expect(
      doesJobMatchAlert(baseJob, {
        skills: ["react"],
        jobAlert: { enabled: true, minSalary: 200000 },
      }).matched
    ).toBe(false);
  });

  it("escapes HTML in generated job alert emails", () => {
    const html = buildJobAlertEmailHtml({
      candidateName: "<script>alert(1)</script>",
      job: { ...baseJob, title: "Engineer <Dev>" },
      companyName: 'Acme "Tech"',
      matchedSkills: ["React.js"],
      jobUrl: "http://localhost:3000/jobs/123",
    });

    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("Engineer &lt;Dev&gt;");
    expect(html).toContain("Acme &quot;Tech&quot;");
  });
});

describe("Candidate Job Alert API & Publish Email Trigger", () => {
  beforeEach(() => {
    mockedSendHtmlEmail.mockReset();
    mockedSendHtmlEmail.mockResolvedValue({ messageId: "mock-id" } as never);
  });

  it("manages candidate alert preferences, enforces role checks, sends alerts on publish without duplicates, and tolerates SMTP failure", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: employerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: matchCandidate, email: matchEmail } =
      await registerAndLogin("CANDIDATE");
    const { agent: mismatchCandidate } = await registerAndLogin("CANDIDATE");
    const { agent: disabledCandidate } = await registerAndLogin("CANDIDATE");
    const {
      agent: blockedCandidate,
      user: blockedUser,
    } = await registerAndLogin("CANDIDATE");

    // Employer blocked from candidate job-alerts route (403)
    const employerForbidden = await employerAgent.get(
      "/api/v1/candidate/job-alerts"
    );
    expect(employerForbidden.status).toBe(403);

    // Matching candidate sets profile skills + enables job alert
    await matchCandidate.put("/api/v1/candidate/profile").send({
      skills: ["reactjs", "node"],
    });
    const saveAlertRes = await matchCandidate
      .put("/api/v1/candidate/job-alerts")
      .send({
        enabled: true,
        workModes: ["REMOTE"],
        jobTypes: ["FULL_TIME"],
        location: "Dhaka",
        minSalary: 80000,
      });
    expect(saveAlertRes.status).toBe(200);
    expect(saveAlertRes.body.data.enabled).toBe(true);
    expect(saveAlertRes.body.data.effectiveSkills).toEqual([
      "reactjs",
      "node",
    ]);

    // Mismatching candidate enables alert for Python/ONSITE
    await mismatchCandidate.put("/api/v1/candidate/job-alerts").send({
      enabled: true,
      skills: ["python"],
      workModes: ["ONSITE"],
    });

    // Disabled candidate has matching skill but alert disabled
    await disabledCandidate.put("/api/v1/candidate/job-alerts").send({
      enabled: false,
      skills: ["react"],
    });

    // Blocked candidate enables matching alert, then gets blocked
    await blockedCandidate.put("/api/v1/candidate/job-alerts").send({
      enabled: true,
      skills: ["react"],
    });
    await User.findByIdAndUpdate(blockedUser._id, {
      accountStatus: AccountStatus.BLOCKED,
    });

    await createApprovedCompany(employerAgent, adminAgent, {
      name: "Alert Corp",
    });

    // Create draft & publish matching job
    const deadline = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const createJobRes = await employerAgent.post("/api/v1/jobs").send({
      title: "Frontend React Engineer",
      description:
        "We are looking for an experienced React and TypeScript developer to join our product team.",
      skills: ["React", "TypeScript"],
      type: "FULL_TIME",
      workMode: "REMOTE",
      location: "Dhaka",
      salary: { min: 90000, max: 130000, currency: "BDT", hidden: false },
      experienceLevel: "Mid-level",
      openings: 2,
      deadline: deadline.toISOString(),
    });
    expect(createJobRes.status).toBe(201);
    const jobId = createJobRes.body.data._id as string;

    // Draft creation does NOT trigger alert emails
    expect(mockedSendHtmlEmail).not.toHaveBeenCalled();

    const publishRes = await employerAgent
      .patch(`/api/v1/jobs/${jobId}/status`)
      .send({ status: "PUBLISHED" });
    expect(publishRes.status).toBe(200);

    expect(mockedSendHtmlEmail).toHaveBeenCalledTimes(1);
    expect(mockedSendHtmlEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: matchEmail,
        subject: expect.stringContaining("Frontend React Engineer"),
        html: expect.stringContaining(`/jobs/${jobId}`),
      })
    );

    // Close and re-publish same job -> no duplicate email sent to matchCandidate
    await employerAgent
      .patch(`/api/v1/jobs/${jobId}/status`)
      .send({ status: "CLOSED" });
    await employerAgent
      .patch(`/api/v1/jobs/${jobId}/status`)
      .send({ status: "PUBLISHED" });

    expect(mockedSendHtmlEmail).toHaveBeenCalledTimes(1);

    // SMTP failure when publishing another job must NOT fail the publish API
    mockedSendHtmlEmail.mockRejectedValueOnce(new Error("SMTP down"));
    const secondJob = await createAndPublishJob(employerAgent, {
      title: "Node.js Backend Engineer",
      skills: ["Node.js"],
      workMode: "REMOTE",
      type: "FULL_TIME",
      location: "Dhaka",
      salary: { min: 100000, max: 140000, currency: "BDT", hidden: false },
    });
    expect(secondJob.status).toBe("PUBLISHED");
  });
});
