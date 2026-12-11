import request from "supertest";
import app, { getAllowedOrigins } from "../src/app";

describe("Security Hardening (Helmet, CORS, Body Size Limit)", () => {
  it("sets Helmet headers and disables x-powered-by", async () => {
    const res = await request(app).get("/");

    expect(res.status).toBe(200);
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBeDefined();
    expect(res.headers["content-security-policy"]).toBeDefined();
  });

  it("restricts production CORS origins strictly to FRONTEND_URL while allowing localhost only outside production", () => {
    const prodOrigins = getAllowedOrigins(
      "production",
      "https://hireflowbd.vercel.app/"
    );
    expect(prodOrigins).toEqual(["https://hireflowbd.vercel.app"]);
    expect(prodOrigins).not.toContain("http://localhost:3000");
    expect(prodOrigins).not.toContain("http://localhost:5173");

    const devOrigins = getAllowedOrigins(
      "development",
      "https://hireflowbd.vercel.app/"
    );
    expect(devOrigins).toEqual([
      "https://hireflowbd.vercel.app",
      "http://localhost:3000",
      "http://localhost:5173",
    ]);
  });

  it("allows configured origin with credentials and rejects unknown browser origins", async () => {
    const allowedRes = await request(app)
      .get("/")
      .set("Origin", "http://localhost:3000");
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers["access-control-allow-origin"]).toBe(
      "http://localhost:3000"
    );
    expect(allowedRes.headers["access-control-allow-credentials"]).toBe("true");

    const blockedRes = await request(app)
      .get("/")
      .set("Origin", "https://evil-site.example");
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("rejects JSON payloads larger than 1MB with 413", async () => {
    const oversizedPayload = {
      data: "a".repeat(1024 * 1024 + 1024),
    };

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send(oversizedPayload);

    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
  });
});
