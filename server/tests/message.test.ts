import http from "node:http";
import request from "supertest";
import app from "../src/app";
import { closeSocket, initSocket } from "../src/app/config/socket";
import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

async function openSocketPollingSession(
  baseUrl: string,
  cookieHeader: string
): Promise<string> {
  const openRes = await fetch(
    `${baseUrl}/socket.io/?EIO=4&transport=polling`,
    { headers: { Cookie: cookieHeader } }
  );
  const openBody = await openRes.text();
  const handshake = JSON.parse(openBody.slice(1)) as { sid: string };

  await fetch(
    `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${handshake.sid}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=UTF-8",
        Cookie: cookieHeader,
      },
      body: "40",
    }
  );

  await fetch(
    `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${handshake.sid}`,
    { headers: { Cookie: cookieHeader } }
  );

  return handshake.sid;
}

async function loginForCookieHeader(
  httpServer: http.Server,
  email: string,
  password: string
): Promise<string> {
  const loginRes = await request(httpServer)
    .post("/api/v1/auth/login")
    .send({ email, password });
  const rawCookies = loginRes.headers["set-cookie"] as
    | string[]
    | string
    | undefined;
  return Array.isArray(rawCookies)
    ? rawCookies.map((c) => c.split(";")[0]).join("; ")
    : (rawCookies ?? "");
}

describe("Application Chat (Messages) Integration", () => {
  it("allows candidate and hiring company members to exchange messages, tracks readAt, and emits Socket.IO events + notifications", async () => {
    const httpServer = http.createServer(app);
    initSocket(httpServer);

    await new Promise<void>((resolve) => {
      httpServer.listen(0, "127.0.0.1", () => resolve());
    });

    try {
      const address = httpServer.address();
      if (!address || typeof address === "string") {
        throw new Error("Expected ephemeral TCP port.");
      }
      const baseUrl = `http://127.0.0.1:${address.port}`;

      const { agent: adminAgent } = await createSuperAdminAgent();
      const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
      const {
        agent: recruiterAgent,
        email: recruiterEmail,
        password: recruiterPassword,
      } = await registerAndLogin("EMPLOYER");
      const {
        agent: candidateAgent,
        user: candidateUser,
        email: candidateEmail,
        password: candidatePassword,
      } = await registerAndLogin("CANDIDATE");

      const company = await createApprovedCompany(ownerAgent, adminAgent, {
        name: "Chat Tech",
      });

      const inviteRes = await ownerAgent
        .post(`/api/v1/companies/${company._id}/members`)
        .send({ email: recruiterEmail, role: "RECRUITER" });
      expect(inviteRes.status).toBe(201);
      await recruiterAgent
        .patch(`/api/v1/companies/invitations/${inviteRes.body.data._id}/respond`)
        .send({ action: "ACCEPT" });

      const job = await createAndPublishJob(ownerAgent);
      await uploadCandidateResume(candidateAgent);
      const applyRes = await candidateAgent
        .post(`/api/v1/jobs/${job._id}/apply`)
        .send({});
      expect(applyRes.status).toBe(201);
      const applicationId = applyRes.body.data._id as string;

      const candidateCookie = await loginForCookieHeader(
        httpServer,
        candidateEmail,
        candidatePassword
      );
      const recruiterCookie = await loginForCookieHeader(
        httpServer,
        recruiterEmail,
        recruiterPassword
      );

      const candidateSid = await openSocketPollingSession(
        baseUrl,
        candidateCookie
      );
      const recruiterSid = await openSocketPollingSession(
        baseUrl,
        recruiterCookie
      );

      // 1. Recruiter sends message -> candidate receives socket event + notification
      const recruiterSendRes = await recruiterAgent
        .post(`/api/v1/applications/${applicationId}/messages`)
        .send({ text: "Hi! Are you available for a quick screening call?" });

      expect(recruiterSendRes.status).toBe(201);
      expect(recruiterSendRes.body.data.text).toBe(
        "Hi! Are you available for a quick screening call?"
      );
      expect(recruiterSendRes.body.data.senderRole).toBe("EMPLOYER");
      expect(recruiterSendRes.body.data.readAt).toBeNull();

      const candidatePollRes = await fetch(
        `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${candidateSid}`,
        { headers: { Cookie: candidateCookie } }
      );
      const candidateEvents = await candidatePollRes.text();
      expect(candidateEvents).toContain("message:new");
      expect(candidateEvents).toContain("quick screening call");

      const candidateNotifs = await candidateAgent.get("/api/v1/notifications");
      expect(
        candidateNotifs.body.data.some(
          (n: { type: string }) => n.type === "MESSAGE_RECEIVED"
        )
      ).toBe(true);

      // 2. Candidate reads messages -> recruiter's message gets readAt + socket message:read
      const candidateReadRes = await candidateAgent.patch(
        `/api/v1/applications/${applicationId}/messages/read`
      );
      expect(candidateReadRes.status).toBe(200);
      expect(candidateReadRes.body.data.modifiedCount).toBe(1);

      const recruiterPollRes = await fetch(
        `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${recruiterSid}`,
        { headers: { Cookie: recruiterCookie } }
      );
      const recruiterEvents = await recruiterPollRes.text();
      expect(recruiterEvents).toContain("message:read");
      expect(recruiterEvents).toContain(candidateUser._id);

      // 3. Candidate replies -> owner and recruiter notified
      const candidateReplyRes = await candidateAgent
        .post(`/api/v1/applications/${applicationId}/messages`)
        .send({ text: "Yes, I am free tomorrow morning!" });
      expect(candidateReplyRes.status).toBe(201);
      expect(candidateReplyRes.body.data.senderRole).toBe("CANDIDATE");

      const ownerNotifs = await ownerAgent.get("/api/v1/notifications");
      expect(
        ownerNotifs.body.data.some(
          (n: { type: string }) => n.type === "MESSAGE_RECEIVED"
        )
      ).toBe(true);

      // 4. List messages in chronological order
      const listRes = await ownerAgent.get(
        `/api/v1/applications/${applicationId}/messages`
      );
      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(2);
      expect(listRes.body.data[0].senderRole).toBe("EMPLOYER");
      expect(listRes.body.data[0].readAt).not.toBeNull();
      expect(listRes.body.data[1].senderRole).toBe("CANDIDATE");
      expect(listRes.body.data[1].readAt).toBeNull();
    } finally {
      await closeSocket();
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    }
  });

  it("enforces role/ownership permissions (401/403), validates text, and blocks sending on withdrawn applications", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: otherEmployerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");
    const { agent: otherCandidateAgent } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(ownerAgent, adminAgent, {
      name: "Guard Corp",
    });
    await createApprovedCompany(otherEmployerAgent, adminAgent, {
      name: "Rival Corp",
    });

    const job = await createAndPublishJob(ownerAgent);
    await uploadCandidateResume(candidateAgent);
    const applyRes = await candidateAgent
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({});
    const applicationId = applyRes.body.data._id as string;

    // Unauthenticated rejected (401)
    const unauthRes = await request(app).get(
      `/api/v1/applications/${applicationId}/messages`
    );
    expect(unauthRes.status).toBe(401);

    // Empty text rejected (400)
    const emptyTextRes = await candidateAgent
      .post(`/api/v1/applications/${applicationId}/messages`)
      .send({ text: "   " });
    expect(emptyTextRes.status).toBe(400);

    // Another candidate blocked (403)
    const otherCandidateGet = await otherCandidateAgent.get(
      `/api/v1/applications/${applicationId}/messages`
    );
    expect(otherCandidateGet.status).toBe(403);

    // Employer from another company blocked (403)
    const rivalSendRes = await otherEmployerAgent
      .post(`/api/v1/applications/${applicationId}/messages`)
      .send({ text: "Sneaky message" });
    expect(rivalSendRes.status).toBe(403);

    // Super admin blocked from private application chat (403)
    const adminReadRes = await adminAgent.get(
      `/api/v1/applications/${applicationId}/messages`
    );
    expect(adminReadRes.status).toBe(403);

    // Withdraw application -> reading history allowed, sending blocked (400)
    const withdrawRes = await candidateAgent.patch(
      `/api/v1/applications/${applicationId}/withdraw`
    );
    expect(withdrawRes.status).toBe(200);

    const historyAfterWithdraw = await candidateAgent.get(
      `/api/v1/applications/${applicationId}/messages`
    );
    expect(historyAfterWithdraw.status).toBe(200);

    const sendAfterWithdraw = await ownerAgent
      .post(`/api/v1/applications/${applicationId}/messages`)
      .send({ text: "Following up after withdraw" });
    expect(sendAfterWithdraw.status).toBe(400);
  });
});
