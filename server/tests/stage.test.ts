import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

describe("Application Stage Transition Integration", () => {
  it("allows valid transition (APPLIED -> SCREENING) and rejects invalid/terminal transitions (400)", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: employerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(employerAgent, adminAgent);
    const job = await createAndPublishJob(employerAgent);
    await uploadCandidateResume(candidateAgent);

    const applyRes = await candidateAgent
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({ coverLetter: "Application for stage transition test." });

    const applicationId = applyRes.body.data._id;

    // 1. Valid transition: APPLIED -> SCREENING
    const screeningRes = await employerAgent
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "SCREENING", note: "Strong TypeScript background" });

    expect(screeningRes.status).toBe(200);
    expect(screeningRes.body.data.stage).toBe("SCREENING");
    expect(screeningRes.body.data.history.length).toBeGreaterThanOrEqual(2);

    // 2. Invalid jump: SCREENING -> HIRED (must go through INTERVIEW -> OFFER)
    const invalidJumpRes = await employerAgent
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "HIRED" });

    expect(invalidJumpRes.status).toBe(400);
    expect(invalidJumpRes.body.success).toBe(false);

    // 3. Valid transition to terminal stage: SCREENING -> REJECTED
    const rejectRes = await employerAgent
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "REJECTED", note: "Role filled" });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.stage).toBe("REJECTED");

    // 4. Terminal stage cannot transition further: REJECTED -> INTERVIEW -> 400
    const afterTerminalRes = await employerAgent
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "INTERVIEW" });

    expect(afterTerminalRes.status).toBe(400);
    expect(afterTerminalRes.body.success).toBe(false);
  });
});
