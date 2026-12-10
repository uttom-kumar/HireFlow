import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

describe("Interview Scheduling Integration", () => {
  it("enforces INTERVIEW stage, future date, http/https link, and notifies candidate on schedule, reschedule, and cancel", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(ownerAgent, adminAgent, {
      name: "Interview Corp",
    });
    const job = await createAndPublishJob(ownerAgent);
    await uploadCandidateResume(candidateAgent);

    const applyRes = await candidateAgent
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({});
    const applicationId = applyRes.body.data._id;

    const futureDate1 = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const futureDate2 = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    // 1. Cannot schedule while stage is APPLIED -> 400
    const wrongStageRes = await ownerAgent
      .post(`/api/v1/applications/${applicationId}/interviews`)
      .send({
        scheduledAt: futureDate1,
        mode: "ONLINE",
        link: "https://meet.google.com/abc-defg-hij",
      });
    expect(wrongStageRes.status).toBe(400);

    // Move to SCREENING -> INTERVIEW
    await ownerAgent
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "SCREENING" });
    await ownerAgent
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "INTERVIEW" });

    // 2. Rejects past date & javascript: link -> 400
    const pastDateRes = await ownerAgent
      .post(`/api/v1/applications/${applicationId}/interviews`)
      .send({
        scheduledAt: pastDate,
        mode: "ONLINE",
        link: "https://meet.google.com/abc-defg-hij",
      });
    expect(pastDateRes.status).toBe(400);

    const unsafeLinkRes = await ownerAgent
      .post(`/api/v1/applications/${applicationId}/interviews`)
      .send({
        scheduledAt: futureDate1,
        mode: "ONLINE",
        link: "javascript:alert(1)",
      });
    expect(unsafeLinkRes.status).toBe(400);

    // 3. Schedule valid ONLINE interview -> 201
    const scheduleRes = await ownerAgent
      .post(`/api/v1/applications/${applicationId}/interviews`)
      .send({
        scheduledAt: futureDate1,
        mode: "ONLINE",
        link: "https://meet.google.com/abc-defg-hij",
        note: "Technical system design round",
      });
    expect(scheduleRes.status).toBe(201);
    expect(scheduleRes.body.data.status).toBe("SCHEDULED");
    const interviewId = scheduleRes.body.data._id;

    // Duplicate active SCHEDULED interview -> 409
    const duplicateRes = await ownerAgent
      .post(`/api/v1/applications/${applicationId}/interviews`)
      .send({
        scheduledAt: futureDate2,
        mode: "ONSITE",
        location: "Dhaka HQ",
      });
    expect(duplicateRes.status).toBe(409);

    // Candidate sees upcoming interview & INTERVIEW_SCHEDULED notification
    const upcomingRes = await candidateAgent.get(
      "/api/v1/interviews/me?upcoming=true"
    );
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.data.length).toBe(1);
    expect(upcomingRes.body.data[0].link).toBe(
      "https://meet.google.com/abc-defg-hij"
    );

    // 4. Reschedule to ONSITE -> 200
    const rescheduleRes = await ownerAgent
      .patch(`/api/v1/interviews/${interviewId}`)
      .send({
        scheduledAt: futureDate2,
        mode: "ONSITE",
        location: "Banani Office, Dhaka",
        note: "Updated to onsite",
      });
    expect(rescheduleRes.status).toBe(200);
    expect(rescheduleRes.body.data.mode).toBe("ONSITE");
    expect(rescheduleRes.body.data.location).toBe("Banani Office, Dhaka");
    expect(rescheduleRes.body.data.link).toBe("");

    // 5. Cancel -> 200 and removed from upcoming
    const cancelRes = await ownerAgent
      .patch(`/api/v1/interviews/${interviewId}/status`)
      .send({ status: "CANCELLED", note: "Panel unavailable" });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe("CANCELLED");

    const upcomingAfterCancel = await candidateAgent.get(
      "/api/v1/interviews/me?upcoming=true"
    );
    expect(upcomingAfterCancel.body.data.length).toBe(0);

    // Candidate received all 3 interview notifications
    const notifRes = await candidateAgent.get("/api/v1/notifications");
    const types = notifRes.body.data.map((n: { type: string }) => n.type);
    expect(types).toContain("INTERVIEW_SCHEDULED");
    expect(types).toContain("INTERVIEW_RESCHEDULED");
    expect(types).toContain("INTERVIEW_CANCELLED");
  });

  it("blocks cross-company employers and other candidates with 403", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerA } = await registerAndLogin("EMPLOYER");
    const { agent: ownerB } = await registerAndLogin("EMPLOYER");
    const { agent: candidateA } = await registerAndLogin("CANDIDATE");
    const { agent: candidateB } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(ownerA, adminAgent, { name: "Alpha Co" });
    await createApprovedCompany(ownerB, adminAgent, { name: "Beta Co" });
    const job = await createAndPublishJob(ownerA);
    await uploadCandidateResume(candidateA);

    const applyRes = await candidateA
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({});
    const applicationId = applyRes.body.data._id;

    await ownerA
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "SCREENING" });
    await ownerA
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .send({ stage: "INTERVIEW" });

    const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

    const scheduleRes = await ownerA
      .post(`/api/v1/applications/${applicationId}/interviews`)
      .send({
        scheduledAt: futureDate,
        mode: "ONLINE",
        link: "https://meet.google.com/xyz-1234-abc",
      });
    const interviewId = scheduleRes.body.data._id;

    // Cross-company employer -> 403
    expect(
      (
        await ownerB
          .post(`/api/v1/applications/${applicationId}/interviews`)
          .send({
            scheduledAt: futureDate,
            mode: "ONLINE",
            link: "https://meet.google.com/hack",
          })
      ).status
    ).toBe(403);

    expect(
      (await ownerB.get(`/api/v1/applications/${applicationId}/interviews`))
        .status
    ).toBe(403);

    expect(
      (
        await ownerB
          .patch(`/api/v1/interviews/${interviewId}`)
          .send({ note: "Hacked" })
      ).status
    ).toBe(403);

    expect(
      (
        await ownerB
          .patch(`/api/v1/interviews/${interviewId}/status`)
          .send({ status: "CANCELLED" })
      ).status
    ).toBe(403);

    // Other candidate cannot view Candidate A's application interviews -> 403
    expect(
      (
        await candidateB.get(
          `/api/v1/applications/${applicationId}/interviews`
        )
      ).status
    ).toBe(403);

    // Other candidate's /interviews/me does not include Candidate A's interview
    const otherUpcoming = await candidateB.get("/api/v1/interviews/me");
    expect(otherUpcoming.status).toBe(200);
    expect(otherUpcoming.body.data.length).toBe(0);
  });
});
