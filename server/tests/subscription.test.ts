import request from "supertest";
import app from "../src/app";
import {
  PaymentTransaction,
  PaymentTransactionStatus,
} from "../src/app/modules/payments/paymentTransaction.model";
import {
  SubscriptionPlan,
  SubscriptionStatus,
} from "../src/app/modules/payments/subscription.interface";
import { Subscription } from "../src/app/modules/payments/subscription.model";
import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
} from "./helpers/testHelpers";

describe("Subscriptions, SSLCommerz Sandbox & Job Limit Integration", () => {
  const originalStoreId = process.env.SSLCOMMERZ_STORE_ID;
  const originalStorePass = process.env.SSLCOMMERZ_STORE_PASSWD;
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
    if (originalStoreId === undefined) {
      delete process.env.SSLCOMMERZ_STORE_ID;
    } else {
      process.env.SSLCOMMERZ_STORE_ID = originalStoreId;
    }
    if (originalStorePass === undefined) {
      delete process.env.SSLCOMMERZ_STORE_PASSWD;
    } else {
      process.env.SSLCOMMERZ_STORE_PASSWD = originalStorePass;
    }
  });

  it("enforces FREE plan limit (3 active published jobs), frees slot on close, and falls back when PRO expires", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
    const company = await createApprovedCompany(ownerAgent, adminAgent, {
      name: "Quota Corp",
    });

    const subRes = await ownerAgent.get("/api/v1/payments/subscription");
    expect(subRes.status).toBe(200);
    expect(subRes.body.data.plan).toBe("FREE");
    expect(subRes.body.data.jobLimit).toBe(3);
    expect(subRes.body.data.remainingSlots).toBe(3);
    expect(subRes.body.data.isSandbox).toBe(true);

    const job1 = await createAndPublishJob(ownerAgent, { title: "Role 1" });
    await createAndPublishJob(ownerAgent, { title: "Role 2" });
    await createAndPublishJob(ownerAgent, { title: "Role 3" });

    const deadline = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const draft4Res = await ownerAgent.post("/api/v1/jobs").send({
      title: "Role 4 Blocked",
      description: "Full description for role number four testing job limit.",
      skills: ["TypeScript"],
      type: "FULL_TIME",
      workMode: "REMOTE",
      location: "Dhaka",
      experienceLevel: "Mid-level",
      openings: 1,
      deadline: deadline.toISOString(),
    });
    expect(draft4Res.status).toBe(201);
    const job4Id = draft4Res.body.data._id as string;

    const publish4Fail = await ownerAgent
      .patch(`/api/v1/jobs/${job4Id}/status`)
      .send({ status: "PUBLISHED" });
    expect(publish4Fail.status).toBe(403);
    expect(publish4Fail.body.message).toContain("FREE plan limit");

    await ownerAgent
      .patch(`/api/v1/jobs/${job1._id}/status`)
      .send({ status: "CLOSED" });

    const publish4Ok = await ownerAgent
      .patch(`/api/v1/jobs/${job4Id}/status`)
      .send({ status: "PUBLISHED" });
    expect(publish4Ok.status).toBe(200);

    await Subscription.findOneAndUpdate(
      { companyId: company._id },
      {
        $set: {
          plan: SubscriptionPlan.PRO,
          status: SubscriptionStatus.ACTIVE,
          jobLimit: 25,
          expiresAt: new Date(Date.now() - 60_000),
          providerRef: "HF_expired_123",
        },
      },
      { upsert: true }
    );

    const expiredCheck = await ownerAgent.get("/api/v1/payments/subscription");
    expect(expiredCheck.status).toBe(200);
    expect(expiredCheck.body.data.plan).toBe("FREE");
    expect(expiredCheck.body.data.status).toBe("EXPIRED");
    expect(expiredCheck.body.data.jobLimit).toBe(3);
  });

  it("enforces role permissions, initiates SSLCommerz sandbox checkout, validates callbacks & tampering guards, and cancels cleanly", async () => {
    process.env.SSLCOMMERZ_STORE_ID = "hireflow_sandbox_store";
    process.env.SSLCOMMERZ_STORE_PASSWD = "hireflow_sandbox_pass";

    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerAgent } = await registerAndLogin("EMPLOYER");
    const { agent: recruiterAgent, email: recruiterEmail } =
      await registerAndLogin("EMPLOYER");
    const { agent: candidateAgent } = await registerAndLogin("CANDIDATE");

    const company = await createApprovedCompany(ownerAgent, adminAgent, {
      name: "SSLCommerz Co",
    });

    const inviteRes = await ownerAgent
      .post(`/api/v1/companies/${company._id}/members`)
      .send({ email: recruiterEmail, role: "RECRUITER" });
    await recruiterAgent
      .patch(`/api/v1/companies/invitations/${inviteRes.body.data._id}/respond`)
      .send({ action: "ACCEPT" });

    // Candidate blocked (403)
    const candidateSubRes = await candidateAgent.get(
      "/api/v1/payments/subscription"
    );
    expect(candidateSubRes.status).toBe(403);

    // Recruiter can view plan, cannot initiate checkout (403)
    const recruiterViewRes = await recruiterAgent.get(
      "/api/v1/payments/subscription"
    );
    expect(recruiterViewRes.status).toBe(200);
    expect(recruiterViewRes.body.data.sslcommerzConfigured).toBe(true);

    const recruiterCheckoutRes = await recruiterAgent.post(
      "/api/v1/payments/checkout"
    );
    expect(recruiterCheckoutRes.status).toBe(403);

    let activeTranId = "";
    let validationMode: "VALID" | "TAMPERED_AMOUNT" = "VALID";

    global.fetch = jest.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();

      if (url.includes("/gwprocess/v4/api.php") && init?.method === "POST") {
        const bodyParams = new URLSearchParams(String(init.body ?? ""));
        activeTranId = bodyParams.get("tran_id") ?? "";
        return new Response(
          JSON.stringify({
            status: "SUCCESS",
            sessionkey: "sandbox_sess_abc",
            GatewayPageURL: `https://sandbox.sslcommerz.com/EasyCheckOut/${activeTranId}`,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      if (url.includes("/validator/api/validationserverAPI.php")) {
        if (validationMode === "TAMPERED_AMOUNT") {
          return new Response(
            JSON.stringify({
              status: "VALID",
              tran_id: activeTranId,
              val_id: "val_tampered",
              amount: "100.00",
              currency: "BDT",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            status: "VALID",
            tran_id: activeTranId,
            val_id: "val_valid_123",
            amount: "1500.00",
            currency: "BDT",
            bank_tran_id: "bank_tx_999",
            card_type: "VISA-Dutch Bangla",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      return new Response(JSON.stringify({ status: "FAILED" }), { status: 400 });
    }) as typeof fetch;

    // 1. Tampered amount fails validation & does NOT activate PRO
    const checkout1 = await ownerAgent.post("/api/v1/payments/checkout");
    expect(checkout1.status).toBe(200);
    expect(checkout1.body.data.gatewayUrl).toContain("sandbox.sslcommerz.com");
    const tamperedTranId = checkout1.body.data.tranId as string;

    validationMode = "TAMPERED_AMOUNT";
    const tamperedCallbackRes = await request(app)
      .post("/api/v1/payments/sslcommerz/success")
      .type("form")
      .send({ tran_id: tamperedTranId, val_id: "val_tampered" });
    expect(tamperedCallbackRes.status).toBe(303);
    expect(tamperedCallbackRes.headers.location).toContain("status=failed");

    const stillFree = await ownerAgent.get("/api/v1/payments/subscription");
    expect(stillFree.body.data.plan).toBe("FREE");

    // 2. Valid payment activates PRO & expands job publish limit to 25
    const checkout2 = await ownerAgent.post("/api/v1/payments/checkout");
    expect(checkout2.status).toBe(200);
    const validTranId = checkout2.body.data.tranId as string;

    validationMode = "VALID";
    const successCallbackRes = await request(app)
      .post("/api/v1/payments/sslcommerz/success")
      .type("form")
      .send({ tran_id: validTranId, val_id: "val_valid_123" });
    expect(successCallbackRes.status).toBe(303);
    expect(successCallbackRes.headers.location).toContain("status=success");

    const proSub = await ownerAgent.get("/api/v1/payments/subscription");
    expect(proSub.body.data.plan).toBe("PRO");
    expect(proSub.body.data.jobLimit).toBe(25);

    const txRecord = await PaymentTransaction.findOne({
      tranId: validTranId,
    }).lean();
    expect(txRecord?.status).toBe(PaymentTransactionStatus.PAID);
    expect(txRecord?.valId).toBe("val_valid_123");

    // Publish 4 jobs cleanly under PRO
    await createAndPublishJob(ownerAgent, { title: "Pro 1" });
    await createAndPublishJob(ownerAgent, { title: "Pro 2" });
    await createAndPublishJob(ownerAgent, { title: "Pro 3" });
    const pro4 = await createAndPublishJob(ownerAgent, { title: "Pro 4" });
    expect(pro4.status).toBe("PUBLISHED");

    // 3. Cancel PRO reverts back to FREE (limit 3)
    const cancelPlanRes = await ownerAgent.post("/api/v1/payments/cancel");
    expect(cancelPlanRes.status).toBe(200);
    expect(cancelPlanRes.body.data.plan).toBe("FREE");
    expect(cancelPlanRes.body.data.status).toBe("CANCELLED");

    // 4. Fail & Cancel gateway callbacks mark transaction and redirect cleanly
    const checkout3 = await ownerAgent.post("/api/v1/payments/checkout");
    const cancelledTranId = checkout3.body.data.tranId as string;
    const cancelCallbackRes = await request(app)
      .post("/api/v1/payments/sslcommerz/cancel")
      .type("form")
      .send({ tran_id: cancelledTranId });
    expect(cancelCallbackRes.status).toBe(303);
    expect(cancelCallbackRes.headers.location).toContain("status=cancelled");

    const cancelledTx = await PaymentTransaction.findOne({
      tranId: cancelledTranId,
    }).lean();
    expect(cancelledTx?.status).toBe(PaymentTransactionStatus.CANCELLED);

    // 5. IPN callback validates & activates PRO
    const checkout4 = await ownerAgent.post("/api/v1/payments/checkout");
    const ipnTranId = checkout4.body.data.tranId as string;
    const ipnRes = await request(app)
      .post("/api/v1/payments/sslcommerz/ipn")
      .type("form")
      .send({ tran_id: ipnTranId, val_id: "val_valid_123" });
    expect(ipnRes.status).toBe(200);
    expect(ipnRes.body).toEqual({ received: true, verified: true });

    const finalSub = await ownerAgent.get("/api/v1/payments/subscription");
    expect(finalSub.body.data.plan).toBe("PRO");
  });
});
