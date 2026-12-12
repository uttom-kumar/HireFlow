import request from "supertest";
import app from "../src/app";
import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
} from "./helpers/testHelpers";

describe("Admin Audit Log Integration", () => {
  it("records audit logs for company verify/reject, user block/unblock, and job hide/restore with filters and pagination", async () => {
    const { agent: adminAgent, user: adminUser } = await createSuperAdminAgent();
    const { agent: employerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: secondEmployerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent, user: candidateUser } =
      await registerAndLogin("CANDIDATE");

    // 1. Company approved -> COMPANY_APPROVED
    const company1 = await createApprovedCompany(employerAgent, adminAgent, {
      name: "Audit Approved Corp",
    });

    // 2. Second company rejected -> COMPANY_REJECTED with reason
    const createSecondCompany = await secondEmployerAgent
      .post("/api/v1/companies")
      .send({ name: "Audit Rejected Co", description: "Test company" });
    expect(createSecondCompany.status).toBe(201);
    const company2Id = createSecondCompany.body.data._id as string;

    const rejectRes = await adminAgent
      .patch(`/api/v1/admin/companies/${company2Id}/verify`)
      .send({ status: "REJECTED", rejectReason: "Incomplete documents" });
    expect(rejectRes.status).toBe(200);

    // 3. Candidate blocked -> USER_BLOCKED, then unblocked -> USER_UNBLOCKED
    const blockRes = await adminAgent
      .patch(`/api/v1/admin/users/${candidateUser._id}/status`)
      .send({ accountStatus: "BLOCKED" });
    expect(blockRes.status).toBe(200);

    const unblockRes = await adminAgent
      .patch(`/api/v1/admin/users/${candidateUser._id}/status`)
      .send({ accountStatus: "ACTIVE" });
    expect(unblockRes.status).toBe(200);

    // 4. Job hidden -> JOB_HIDDEN, then restored -> JOB_RESTORED
    const job = await createAndPublishJob(employerAgent, {
      title: "Audit Moderation Engineer",
    });
    const hideRes = await adminAgent
      .patch(`/api/v1/admin/jobs/${job._id}/moderate`)
      .send({ moderationStatus: "HIDDEN", moderationReason: "Spam keywords" });
    expect(hideRes.status).toBe(200);

    const restoreRes = await adminAgent
      .patch(`/api/v1/admin/jobs/${job._id}/moderate`)
      .send({ moderationStatus: "ACTIVE" });
    expect(restoreRes.status).toBe(200);

    // 5. Fetch all logs (6 total, newest first)
    const allLogsRes = await adminAgent.get("/api/v1/admin/audit-logs?limit=10");
    expect(allLogsRes.status).toBe(200);
    expect(allLogsRes.body.data).toHaveLength(6);
    expect(allLogsRes.body.meta.total).toBe(6);

    const actions = allLogsRes.body.data.map(
      (entry: { action: string }) => entry.action
    );
    expect(actions).toEqual([
      "JOB_RESTORED",
      "JOB_HIDDEN",
      "USER_UNBLOCKED",
      "USER_BLOCKED",
      "COMPANY_REJECTED",
      "COMPANY_APPROVED",
    ]);

    expect(allLogsRes.body.data[0].actorId._id).toBe(adminUser._id);
    expect(allLogsRes.body.data[1].reason).toBe("Spam keywords");
    expect(allLogsRes.body.data[4].reason).toBe("Incomplete documents");
    expect(allLogsRes.body.data[5].targetId).toBe(company1._id);
    expect(allLogsRes.body.data[5].metadata).toEqual({
      previousStatus: "PENDING",
      nextStatus: "APPROVED",
    });

    // 6. Filter by action, targetType, and search
    const actionFilterRes = await adminAgent.get(
      "/api/v1/admin/audit-logs?action=USER_BLOCKED"
    );
    expect(actionFilterRes.status).toBe(200);
    expect(actionFilterRes.body.data).toHaveLength(1);
    expect(actionFilterRes.body.data[0].metadata).toEqual({
      previousStatus: "ACTIVE",
      nextStatus: "BLOCKED",
    });

    const targetFilterRes = await adminAgent.get(
      "/api/v1/admin/audit-logs?targetType=COMPANY"
    );
    expect(targetFilterRes.status).toBe(200);
    expect(targetFilterRes.body.data).toHaveLength(2);

    const searchRes = await adminAgent.get(
      "/api/v1/admin/audit-logs?search=Incomplete"
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].action).toBe("COMPANY_REJECTED");

    // 7. Pagination works
    const pageRes = await adminAgent.get(
      "/api/v1/admin/audit-logs?page=2&limit=2"
    );
    expect(pageRes.status).toBe(200);
    expect(pageRes.body.data).toHaveLength(2);
    expect(pageRes.body.meta.totalPages).toBe(3);

    // 8. Access control & invalid filter
    const invalidFilterRes = await adminAgent.get(
      "/api/v1/admin/audit-logs?action=INVALID"
    );
    expect(invalidFilterRes.status).toBe(400);

    const unauthRes = await request(app).get("/api/v1/admin/audit-logs");
    expect(unauthRes.status).toBe(401);

    const candidateForbidden = await candidateAgent.get(
      "/api/v1/admin/audit-logs"
    );
    expect(candidateForbidden.status).toBe(403);

    const employerForbidden = await employerAgent.get(
      "/api/v1/admin/audit-logs"
    );
    expect(employerForbidden.status).toBe(403);
  });
});
