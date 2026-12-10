import request from "supertest";
import app from "../src/app";

describe("Auth & Registration Integration", () => {
  it("registers a candidate without returning password hash", async () => {
    const res = await request(app).post("/api/v1/user/register").send({
      name: "Alice Candidate",
      username: "alice_candidate",
      email: "Alice@Example.com",
      password: "Password123!",
      role: "CANDIDATE",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe("alice@example.com");
    expect(res.body.data.role).toBe("CANDIDATE");
    expect(res.body.data.password).toBeUndefined();
  });

  it("blocks registering directly as SUPER_ADMIN", async () => {
    const res = await request(app).post("/api/v1/user/register").send({
      name: "Fake Admin",
      username: "fake_admin",
      email: "fakeadmin@example.com",
      password: "Password123!",
      role: "SUPER_ADMIN",
    });

    expect([400, 403]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  it("logs in with valid credentials, sets httpOnly cookies, and authenticates /user/getme", async () => {
    await request(app).post("/api/v1/user/register").send({
      name: "Bob Employer",
      username: "bob_employer",
      email: "bob@example.com",
      password: "Password123!",
      role: "EMPLOYER",
    });

    const agent = request.agent(app);
    const loginRes = await agent.post("/api/v1/auth/login").send({
      email: "bob@example.com",
      password: "Password123!",
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.user.password).toBeUndefined();

    const cookies = loginRes.headers["set-cookie"] as unknown as string[];
    expect(Array.isArray(cookies)).toBe(true);
    expect(cookies.some((c) => c.startsWith("accessToken=") && c.includes("HttpOnly"))).toBe(
      true
    );
    expect(cookies.some((c) => c.startsWith("refreshToken=") && c.includes("HttpOnly"))).toBe(
      true
    );

    const meRes = await agent.get("/api/v1/user/getme");
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe("bob@example.com");
    expect(meRes.body.data.password).toBeUndefined();
  });

  it("rejects login with wrong password and rejects unauthenticated /user/getme", async () => {
    await request(app).post("/api/v1/user/register").send({
      name: "Carol User",
      username: "carol_user",
      email: "carol@example.com",
      password: "Password123!",
      role: "CANDIDATE",
    });

    const badLogin = await request(app).post("/api/v1/auth/login").send({
      email: "carol@example.com",
      password: "WrongPassword!",
    });
    expect([400, 401]).toContain(badLogin.status);
    expect(badLogin.body.success).toBe(false);

    const unauthMe = await request(app).get("/api/v1/user/getme");
    expect(unauthMe.status).toBe(401);
  });
});
