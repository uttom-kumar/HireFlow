import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

describe("Employer Analytics Integration", () => {
  it("computes funnel from application history, zero-filled trend, job sort/pagination, and isolates companies", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerA } = await registerAndLogin("EMPLOYER");
    const { agent: ownerB } = await registerAndLogin("EMPLOYER");
    const { agent: candidate1 } = await registerAndLogin("CANDIDATE");
    const { agent: candidate2 } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(ownerA, adminAgent, { name: "Analytics Co A" });
    await createApprovedCompany(ownerB, adminAgent, { name: "Analytics Co B" });

    const jobA = await createAndPublishJob(ownerA, { title: "Role A" });
    const jobB = await createAndPublishJob(ownerB, { title: "Role B" });

    // Record 2 unique views on Job A and 1 unique view on Job B
    await candidate1.get(`/api/v1/jobs/${jobA._id}`);
    await candidate2.get(`/api/v1/jobs/${jobA._id}`);
    await candidate1.get(`/api/v1/jobs/${jobB._id}`);

    // Candidate 1 & 2 apply to Job A; Candidate 1 applies to Job B
    await uploadCandidateResume(candidate1);
    await uploadCandidateResume(candidate2);

    const apply1 = await candidate1
      .post(`/api/v1/jobs/${jobA._id}/apply`)
      .send({});
    await candidate2.post(`/api/v1/jobs/${jobA._id}/apply`).send({});
    await candidate1.post(`/api/v1/jobs/${jobB._id}/apply`).send({});

    // Move Candidate 1 on Job A: APPLIED -> SCREENING -> INTERVIEW -> REJECTED
    // Funnel must still count APPLIED: 2, SCREENING: 1, INTERVIEW: 1 from history!
    const app1Id = apply1.body.data._id;
    await ownerA
      .patch(`/api/v1/applications/${app1Id}/stage`)
      .send({ stage: "SCREENING" });
    await ownerA
      .patch(`/api/v1/applications/${app1Id}/stage`)
      .send({ stage: "INTERVIEW" });
    await ownerA
      .patch(`/api/v1/applications/${app1Id}/stage`)
      .send({ stage: "REJECTED" });

    const resA = await ownerA.get(
      "/api/v1/analytics/employer?days=7&sort=views&page=1&limit=10"
    );
    expect(resA.status).toBe(200);
    expect(resA.body.success).toBe(true);

    const dataA = resA.body.data;
    expect(dataA.days).toBe(7);
    expect(dataA.overview.totalJobs).toBe(1);
    expect(dataA.overview.publishedJobs).toBe(1);
    expect(dataA.overview.totalViews).toBe(2);
    expect(dataA.overview.totalApplications).toBe(2);
    expect(dataA.overview.viewToApplyRate).toBe(100);

    const funnelMap = new Map<string, number>(
      dataA.funnel.map((item: { stage: string; count: number }) => [
        item.stage,
        item.count,
      ])
    );
    expect(funnelMap.get("APPLIED")).toBe(2);
    expect(funnelMap.get("SCREENING")).toBe(1);
    expect(funnelMap.get("INTERVIEW")).toBe(1);
    expect(funnelMap.get("HIRED")).toBe(0);

    expect(dataA.outcomes.rejected).toBe(1);
    expect(dataA.outcomes.withdrawn).toBe(0);

    expect(dataA.applicationsOverTime.length).toBe(7);
    const totalTrendApps = dataA.applicationsOverTime.reduce(
      (sum: number, item: { applications: number }) => sum + item.applications,
      0
    );
    expect(totalTrendApps).toBe(2);

    expect(dataA.jobPerformance.length).toBe(1);
    expect(dataA.jobPerformance[0].title).toBe("Role A");
    expect(dataA.jobPerformance[0].applications).toBe(2);
    expect(dataA.jobPerformance[0].viewCount).toBe(2);
    expect(dataA.jobsMeta.total).toBe(1);
  });

  it("enforces role, company presence, and query validation (403, 404, 400)", async () => {
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");
    const { agent: newEmployerAgent } = await registerAndLogin("EMPLOYER");

    const candidateRes = await candidateAgent.get("/api/v1/analytics/employer");
    expect(candidateRes.status).toBe(403);

    const noCompanyRes = await newEmployerAgent.get(
      "/api/v1/analytics/employer"
    );
    expect(noCompanyRes.status).toBe(404);

    const { agent: adminAgent } = await createSuperAdminAgent();
    await createApprovedCompany(newEmployerAgent, adminAgent, {
      name: "Validation Co",
    });

    const badDaysRes = await newEmployerAgent.get(
      "/api/v1/analytics/employer?days=15"
    );
    expect(badDaysRes.status).toBe(400);

    const badSortRes = await newEmployerAgent.get(
      "/api/v1/analytics/employer?sort=invalid"
    );
    expect(badSortRes.status).toBe(400);
  });
});
