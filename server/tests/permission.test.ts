import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

describe("Ownership & Recruiter Role Permissions Integration", () => {
  it("blocks another company's employer with 403 across company, job, applicants, and stage endpoints", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerA } = await registerAndLogin("EMPLOYER");
    const { agent: ownerB } = await registerAndLogin("EMPLOYER");
    const { agent: candidate } = await registerAndLogin("CANDIDATE");

    const companyA = await createApprovedCompany(ownerA, adminAgent, {
      name: "Company Alpha",
    });
    await createApprovedCompany(ownerB, adminAgent, { name: "Company Beta" });

    const jobA = await createAndPublishJob(ownerA);
    await uploadCandidateResume(candidate);

    const applyRes = await candidate
      .post(`/api/v1/jobs/${jobA._id}/apply`)
      .send({});
    const applicationId = applyRes.body.data._id;

    // Owner B tries to edit Company A
    const editCompanyRes = await ownerB
      .patch(`/api/v1/companies/${companyA._id}`)
      .send({ location: "Hacked" });
    expect(editCompanyRes.status).toBe(403);

    // Owner B tries to edit Company A's job
    const editJobRes = await ownerB
      .patch(`/api/v1/jobs/${jobA._id}`)
      .send({ title: "Hijacked Job" });
    expect(editJobRes.status).toBe(403);

    // Owner B tries to list Company A's applicants
    const listApplicantsRes = await ownerB.get(
      `/api/v1/jobs/${jobA._id}/applications`
    );
    expect(listApplicantsRes.status).toBe(403);

    // Owner B tries to change application stage on Company A's job
    const stageRes = await ownerB
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "SCREENING" });
    expect(stageRes.status).toBe(403);
  });

  it("allows active RECRUITER to manage jobs/stages while enforcing 403 on owner-only actions", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: recruiterAgent, email: recruiterEmail } =
      await registerAndLogin("EMPLOYER");
    const { agent: thirdEmployer, email: thirdEmail } =
      await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");

    const company = await createApprovedCompany(ownerAgent, adminAgent, {
      name: "Team Corp",
    });

    // Owner invites recruiter
    const inviteRes = await ownerAgent
      .post(`/api/v1/companies/${company._id}/members`)
      .send({ email: recruiterEmail, role: "RECRUITER" });
    expect(inviteRes.status).toBe(201);

    const invitationId = inviteRes.body.data._id;

    // Recruiter accepts invitation
    const acceptRes = await recruiterAgent
      .patch(`/api/v1/companies/invitations/${invitationId}/respond`)
      .send({ action: "ACCEPT" });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe("ACTIVE");

    // Recruiter can create a draft job (201)
    const draftJobRes = await recruiterAgent.post("/api/v1/jobs").send({
      title: "Recruiter Created Role",
      description:
        "Draft role created by an active recruiter inside the verified company.",
      skills: ["React", "TypeScript"],
      type: "FULL_TIME",
      workMode: "HYBRID",
      location: "Dhaka",
      experienceLevel: "Junior",
      openings: 1,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    expect(draftJobRes.status).toBe(201);
    const draftJobId = draftJobRes.body.data._id;

    // Recruiter can publish & review applicants
    const publishedJob = await createAndPublishJob(recruiterAgent, {
      title: "Frontend Role",
    });
    await uploadCandidateResume(candidateAgent);
    const applyRes = await candidateAgent
      .post(`/api/v1/jobs/${publishedJob._id}/apply`)
      .send({});
    const applicationId = applyRes.body.data._id;

    const recruiterStageRes = await recruiterAgent
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "SCREENING" });
    expect(recruiterStageRes.status).toBe(200);

    // Recruiter CANNOT update company profile -> 403
    const updateCompanyRes = await recruiterAgent
      .patch(`/api/v1/companies/${company._id}`)
      .send({ location: "Unauthorized Edit" });
    expect(updateCompanyRes.status).toBe(403);

    // Recruiter CANNOT invite another member -> 403
    const recruiterInviteRes = await recruiterAgent
      .post(`/api/v1/companies/${company._id}/members`)
      .send({ email: thirdEmail, role: "RECRUITER" });
    expect(recruiterInviteRes.status).toBe(403);

    // Recruiter CANNOT delete a draft job -> 403
    const deleteJobRes = await recruiterAgent.delete(
      `/api/v1/jobs/${draftJobId}`
    );
    expect(deleteJobRes.status).toBe(403);

    // Sanity check: thirdEmployer has no relation and still has no company
    const thirdCompanyRes = await thirdEmployer.get("/api/v1/companies/me");
    expect(thirdCompanyRes.status).toBe(404);
  });
});
