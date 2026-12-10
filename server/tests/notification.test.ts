import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

describe("In-App Notifications Integration", () => {
  it("triggers notifications for company verify, team invite, apply, stage change, and job moderation", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: recruiterAgent, email: recruiterEmail } =
      await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");

    // 1. Company approved -> owner receives COMPANY_VERIFIED
    const company = await createApprovedCompany(ownerAgent, adminAgent, {
      name: "Notify Corp",
    });

    const ownerAfterVerify = await ownerAgent.get("/api/v1/notifications");
    expect(ownerAfterVerify.status).toBe(200);
    expect(
      ownerAfterVerify.body.data.some(
        (n: { type: string }) => n.type === "COMPANY_VERIFIED"
      )
    ).toBe(true);

    // 2. Team invite -> invitee receives TEAM_INVITED
    const inviteRes = await ownerAgent
      .post(`/api/v1/companies/${company._id}/members`)
      .send({ email: recruiterEmail, role: "RECRUITER" });
    expect(inviteRes.status).toBe(201);

    const recruiterNotifs = await recruiterAgent.get("/api/v1/notifications");
    expect(
      recruiterNotifs.body.data.some(
        (n: { type: string }) => n.type === "TEAM_INVITED"
      )
    ).toBe(true);

    // Accept invite so recruiter is ACTIVE
    await recruiterAgent
      .patch(`/api/v1/companies/invitations/${inviteRes.body.data._id}/respond`)
      .send({ action: "ACCEPT" });

    // 3. Candidate applies -> owner & active recruiter receive APPLICATION_RECEIVED
    const job = await createAndPublishJob(ownerAgent);
    await uploadCandidateResume(candidateAgent);
    const applyRes = await candidateAgent
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({});
    expect(applyRes.status).toBe(201);

    const ownerAfterApply = await ownerAgent.get("/api/v1/notifications");
    expect(
      ownerAfterApply.body.data.some(
        (n: { type: string }) => n.type === "APPLICATION_RECEIVED"
      )
    ).toBe(true);

    const recruiterAfterApply = await recruiterAgent.get("/api/v1/notifications");
    expect(
      recruiterAfterApply.body.data.some(
        (n: { type: string }) => n.type === "APPLICATION_RECEIVED"
      )
    ).toBe(true);

    // 4. Stage change -> candidate receives STAGE_CHANGED
    const stageRes = await ownerAgent
      .patch(`/api/v1/applications/${applyRes.body.data._id}/stage`)
      .send({ stage: "SCREENING" });
    expect(stageRes.status).toBe(200);

    const candidateNotifs = await candidateAgent.get("/api/v1/notifications");
    expect(
      candidateNotifs.body.data.some(
        (n: { type: string }) => n.type === "STAGE_CHANGED"
      )
    ).toBe(true);

    // 5. Job moderation -> employer receives JOB_MODERATED
    const modRes = await adminAgent
      .patch(`/api/v1/admin/jobs/${job._id}/moderate`)
      .send({ moderationStatus: "HIDDEN", moderationReason: "Duplicate post" });
    expect(modRes.status).toBe(200);

    const ownerAfterMod = await ownerAgent.get("/api/v1/notifications");
    expect(
      ownerAfterMod.body.data.some(
        (n: { type: string }) => n.type === "JOB_MODERATED"
      )
    ).toBe(true);
  });

  it("supports unread count, mark as read, mark all read, and enforces ownership (403)", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: otherAgent } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(ownerAgent, adminAgent, {
      name: "Unread Test Co",
    });

    const unreadBefore = await ownerAgent.get(
      "/api/v1/notifications/unread-count"
    );
    expect(unreadBefore.status).toBe(200);
    expect(unreadBefore.body.data.unreadCount).toBe(1);

    const listRes = await ownerAgent.get("/api/v1/notifications?isRead=false");
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);

    const notifId = listRes.body.data[0]._id;

    // Another user cannot mark owner's notification as read
    const forbiddenRes = await otherAgent.patch(
      `/api/v1/notifications/${notifId}/read`
    );
    expect(forbiddenRes.status).toBe(403);

    // Owner marks as read
    const readOneRes = await ownerAgent.patch(
      `/api/v1/notifications/${notifId}/read`
    );
    expect(readOneRes.status).toBe(200);
    expect(readOneRes.body.data.isRead).toBe(true);

    const unreadAfterOne = await ownerAgent.get(
      "/api/v1/notifications/unread-count"
    );
    expect(unreadAfterOne.body.data.unreadCount).toBe(0);

    // Trigger another notification and test mark all read
    const { email: inviteeEmail } = await registerAndLogin("EMPLOYER");
    const companyRes = await ownerAgent.get("/api/v1/companies/me");
    await ownerAgent
      .post(`/api/v1/companies/${companyRes.body.data._id}/members`)
      .send({ email: inviteeEmail, role: "RECRUITER" });

    // Moderate job to generate another unread for owner
    const job = await createAndPublishJob(ownerAgent);
    await adminAgent
      .patch(`/api/v1/admin/jobs/${job._id}/moderate`)
      .send({ moderationStatus: "HIDDEN", moderationReason: "Policy issue" });

    const readAllRes = await ownerAgent.patch("/api/v1/notifications/read-all");
    expect(readAllRes.status).toBe(200);

    const unreadFinal = await ownerAgent.get(
      "/api/v1/notifications/unread-count"
    );
    expect(unreadFinal.body.data.unreadCount).toBe(0);
  });
});
