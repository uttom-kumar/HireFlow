import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

describe("Job Application Flow Integration", () => {
  it("blocks apply without CV (400), allows apply with CV (201), and blocks duplicate apply (409)", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: employerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(employerAgent, adminAgent);
    const job = await createAndPublishJob(employerAgent);

    // 1. Apply without CV -> 400
    const noCvRes = await candidateAgent
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({ coverLetter: "Excited to apply for this backend role." });

    expect(noCvRes.status).toBe(400);
    expect(noCvRes.body.success).toBe(false);

    // 2. Upload private PDF CV and apply -> 201
    await uploadCandidateResume(candidateAgent);

    const applyRes = await candidateAgent
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({ coverLetter: "Here is my CV and experience summary." });

    expect(applyRes.status).toBe(201);
    expect(applyRes.body.success).toBe(true);
    expect(applyRes.body.data.stage).toBe("APPLIED");

    // 3. Duplicate apply -> 409
    const duplicateRes = await candidateAgent
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({ coverLetter: "Trying to apply twice." });

    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.success).toBe(false);
  });
});
