import http from "node:http";
import request from "supertest";
import webpush from "web-push";
import app from "../src/app";
import { closeSocket, initSocket } from "../src/app/config/socket";
import { NotificationType } from "../src/app/modules/notifications/notification.interface";
import { NotificationServices } from "../src/app/modules/notifications/notification.service";
import { PushSubscription } from "../src/app/modules/notifications/pushSubscription.model";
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

async function openSocketPollingSession(
  baseUrl: string,
  cookieHeader?: string
): Promise<{ sid: string; connectPacket: string }> {
  const openRes = await fetch(
    `${baseUrl}/socket.io/?EIO=4&transport=polling`,
    { headers: cookieHeader ? { Cookie: cookieHeader } : undefined }
  );
  const openBody = await openRes.text();
  const handshake = JSON.parse(openBody.slice(1)) as { sid: string };

  const headers: Record<string, string> = {
    "Content-Type": "text/plain;charset=UTF-8",
  };
  if (cookieHeader) {
    headers.Cookie = cookieHeader;
  }

  await fetch(
    `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${handshake.sid}`,
    {
      method: "POST",
      headers,
      body: "40",
    }
  );

  const pollRes = await fetch(
    `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${handshake.sid}`,
    { headers: cookieHeader ? { Cookie: cookieHeader } : undefined }
  );
  const connectPacket = await pollRes.text();
  return { sid: handshake.sid, connectPacket };
}

describe("Real-time Notifications (Socket.IO)", () => {
  it("authenticates socket via httpOnly cookie, rejects unauthenticated clients, and emits notification:new to target user room", async () => {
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

      // Reject unauthenticated Socket.IO handshake
      const unauthSession = await openSocketPollingSession(baseUrl);
      expect(unauthSession.connectPacket).toContain("44");
      expect(unauthSession.connectPacket).toContain("Unauthorized");

      // Register and log in a candidate via HTTP to obtain real httpOnly cookies
      const { user, email, password } = await registerAndLogin("CANDIDATE");
      const loginRes = await request(httpServer)
        .post("/api/v1/auth/login")
        .send({ email, password });
      const rawCookies = loginRes.headers["set-cookie"] as
        | string[]
        | string
        | undefined;
      const cookieHeader = Array.isArray(rawCookies)
        ? rawCookies.map((c) => c.split(";")[0]).join("; ")
        : (rawCookies ?? "");

      const authSession = await openSocketPollingSession(baseUrl, cookieHeader);
      expect(authSession.connectPacket.startsWith("40")).toBe(true);

      // Emit a notification to this user and verify Engine.IO delivers 42["notification:new", ...]
      await NotificationServices.createNotificationsForUsers([user._id], {
        type: NotificationType.STAGE_CHANGED,
        title: "Application Stage Updated",
        text: "Your application moved to INTERVIEW.",
        link: "/candidate/applications",
      });

      const eventRes = await fetch(
        `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${authSession.sid}`,
        { headers: { Cookie: cookieHeader } }
      );
      const eventPayload = await eventRes.text();
      expect(eventPayload).toContain("notification:new");
      expect(eventPayload).toContain("Application Stage Updated");
      expect(eventPayload).toContain("INTERVIEW");
    } finally {
      await closeSocket();
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    }
  });
});

describe("Web Push Subscriptions & Delivery", () => {
  const originalPublic = process.env.VAPID_PUBLIC_KEY;
  const originalPrivate = process.env.VAPID_PRIVATE_KEY;

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalPublic === undefined) {
      delete process.env.VAPID_PUBLIC_KEY;
    } else {
      process.env.VAPID_PUBLIC_KEY = originalPublic;
    }
    if (originalPrivate === undefined) {
      delete process.env.VAPID_PRIVATE_KEY;
    } else {
      process.env.VAPID_PRIVATE_KEY = originalPrivate;
    }
  });

  it("reports VAPID config, validates & manages subscriptions with ownership, and cleans up 410 endpoints", async () => {
    const { agent: userA, user } = await registerAndLogin("CANDIDATE");
    const { agent: userB } = await registerAndLogin("EMPLOYER");

    // Unauthenticated rejected
    const unauthKeyRes = await request(app).get(
      "/api/v1/notifications/push/vapid-public-key"
    );
    expect(unauthKeyRes.status).toBe(401);

    // Without VAPID keys configured -> enabled: false
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    const disabledKeyRes = await userA.get(
      "/api/v1/notifications/push/vapid-public-key"
    );
    expect(disabledKeyRes.status).toBe(200);
    expect(disabledKeyRes.body.data).toEqual({
      enabled: false,
      publicKey: null,
    });

    // Reject non-HTTPS endpoint
    const invalidSubRes = await userA
      .post("/api/v1/notifications/push/subscribe")
      .send({
        endpoint: "http://insecure.example.com/push/1",
        keys: { p256dh: "key-p256dh", auth: "key-auth" },
      });
    expect(invalidSubRes.status).toBe(400);

    // Save valid subscription for userA
    const endpointA = "https://fcm.googleapis.com/fcm/send/sub-user-a";
    const subRes = await userA
      .post("/api/v1/notifications/push/subscribe")
      .send({
        endpoint: endpointA,
        keys: { p256dh: "p256dh-abc", auth: "auth-xyz" },
      });
    expect(subRes.status).toBe(200);
    expect(subRes.body.data.endpoint).toBe(endpointA);

    // userB cannot unsubscribe userA's endpoint
    const otherUnsubRes = await userB
      .delete("/api/v1/notifications/push/unsubscribe")
      .send({ endpoint: endpointA });
    expect(otherUnsubRes.status).toBe(200);
    expect(otherUnsubRes.body.data.deletedCount).toBe(0);

    // Configure VAPID keys and verify push trigger + 410 cleanup
    const vapidKeys = webpush.generateVAPIDKeys();
    process.env.VAPID_PUBLIC_KEY = vapidKeys.publicKey;
    process.env.VAPID_PRIVATE_KEY = vapidKeys.privateKey;

    const enabledKeyRes = await userA.get(
      "/api/v1/notifications/push/vapid-public-key"
    );
    expect(enabledKeyRes.status).toBe(200);
    expect(enabledKeyRes.body.data).toEqual({
      enabled: true,
      publicKey: vapidKeys.publicKey,
    });

    const expiredEndpoint = "https://fcm.googleapis.com/fcm/send/expired-sub";
    await userA.post("/api/v1/notifications/push/subscribe").send({
      endpoint: expiredEndpoint,
      keys: { p256dh: "p256dh-exp", auth: "auth-exp" },
    });

    const sendSpy = jest
      .spyOn(webpush, "sendNotification")
      .mockImplementation(async (sub) => {
        if (sub.endpoint === expiredEndpoint) {
          const err = new Error("Gone") as Error & { statusCode?: number };
          err.statusCode = 410;
          throw err;
        }
        return { statusCode: 201, body: "", headers: {} };
      });

    await NotificationServices.createNotificationsForUsers([user._id], {
      type: NotificationType.INTERVIEW_SCHEDULED,
      title: "Interview Scheduled",
      text: "Your interview is set for tomorrow at 10:00 AM.",
      link: "/candidate/applications",
    });

    expect(sendSpy).toHaveBeenCalledTimes(2);
    const activeRemaining = await PushSubscription.find({
      userId: user._id,
    }).lean();
    expect(activeRemaining.map((s) => s.endpoint)).toEqual([endpointA]);

    // userA unsubscribes remaining endpoint cleanly
    const ownUnsubRes = await userA
      .delete("/api/v1/notifications/push/unsubscribe")
      .send({ endpoint: endpointA });
    expect(ownUnsubRes.status).toBe(200);
    expect(ownUnsubRes.body.data.deletedCount).toBe(1);
  });
});
