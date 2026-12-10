import request from "supertest";
import app from "../src/app";
import {
  createAndPublishJob,
  createApprovedCompany,
  createSuperAdminAgent,
  registerAndLogin,
  uploadCandidateResume,
} from "./helpers/testHelpers";

describe("Match Score Integration", () => {
  it("calculates candidate job match, saves immutable snapshot on apply, and sorts employer applications by matchScore", async () => {
    const { agent: adminAgent } = await createSuperAdminAgent();
    const { agent: ownerA } = await registerAndLogin("EMPLOYER");
    const { agent: ownerB } = await registerAndLogin("EMPLOYER");
    const { agent: highCandidate } = await registerAndLogin("CANDIDATE");
    const { agent: lowCandidate } = await registerAndLogin("CANDIDATE");

    await createApprovedCompany(ownerA, adminAgent, { name: "Match Corp A" });
    await createApprovedCompany(ownerB, adminAgent, { name: "Match Corp B" });

    // Job skills: ["typescript", "node.js", "mongodb"], experienceLevel: "Mid-level"
    const job = await createAndPublishJob(ownerA, {
      title: "Backend TypeScript Engineer",
    });

    // Logged-out cannot access match score
    const unauthMatch = await request(app).get(`/api/v1/jobs/${job._id}/match`);
    expect(unauthMatch.status).toBe(401);

    // Employer cannot call candidate match endpoint
    const employerMatch = await ownerA.get(`/api/v1/jobs/${job._id}/match`);
    expect(employerMatch.status).toBe(403);

    // Candidate without profile skills gets score: null and helpful hint
    const emptyProfileMatch = await highCandidate.get(
      `/api/v1/jobs/${job._id}/match`
    );
    expect(emptyProfileMatch.status).toBe(200);
    expect(emptyProfileMatch.body.data.score).toBeNull();
    expect(emptyProfileMatch.body.data.suggestionOnly).toBe(true);
    expect(emptyProfileMatch.body.data.reason).toBe("NO_PROFILE");

    // High candidate sets matching skills (aliases included) & 3 years experience -> 100
    await highCandidate.put("/api/v1/candidate/profile").send({
      headline: "Backend Dev",
      skills: ["ts", "nodejs", "mongo"],
      experience: [
        {
          company: "Prev Co",
          title: "Developer",
          from: "2022-01-01T00:00:00.000Z",
          to: "2025-06-01T00:00:00.000Z",
          current: false,
        },
      ],
    });

    // Low candidate sets 1 partial match skill & 0 experience -> 25
    await lowCandidate.put("/api/v1/candidate/profile").send({
      headline: "Junior Dev",
      skills: ["python", "typescript"],
      experience: [],
    });

    const highMatchRes = await highCandidate.get(
      `/api/v1/jobs/${job._id}/match`
    );
    expect(highMatchRes.status).toBe(200);
    expect(highMatchRes.body.data.score).toBe(100);
    expect(highMatchRes.body.data.matchedSkills).toEqual([
      "typescript",
      "node.js",
      "mongodb",
    ]);
    expect(highMatchRes.body.data.missingSkills).toEqual([]);
    expect(highMatchRes.body.data.suggestionOnly).toBe(true);

    const lowMatchRes = await lowCandidate.get(`/api/v1/jobs/${job._id}/match`);
    expect(lowMatchRes.status).toBe(200);
    expect(lowMatchRes.body.data.score).toBe(25);
    expect(lowMatchRes.body.data.matchedSkills).toEqual(["typescript"]);
    expect(lowMatchRes.body.data.missingSkills).toEqual(["node.js", "mongodb"]);

    // Low candidate applies first, high candidate applies second
    await uploadCandidateResume(lowCandidate);
    await uploadCandidateResume(highCandidate);

    const lowApply = await lowCandidate
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({ coverLetter: "Applying with current skills." });
    expect(lowApply.status).toBe(201);
    expect(lowApply.body.data.matchScore).toBe(25);
    expect(lowApply.body.data.matchDetails.matchedSkills).toEqual([
      "typescript",
    ]);

    const highApply = await highCandidate
      .post(`/api/v1/jobs/${job._id}/apply`)
      .send({ coverLetter: "Strong match here." });
    expect(highApply.status).toBe(201);
    expect(highApply.body.data.matchScore).toBe(100);

    // Low candidate updates profile AFTER applying; snapshot on application must NOT change
    await lowCandidate.put("/api/v1/candidate/profile").send({
      headline: "Updated Dev",
      skills: ["typescript", "node.js", "mongodb"],
      experience: [
        {
          company: "Big Co",
          title: "Senior",
          from: "2020-01-01T00:00:00.000Z",
          to: "2025-01-01T00:00:00.000Z",
          current: false,
        },
      ],
    });

    // Live match endpoint reflects updated profile (100)
    const updatedLiveMatch = await lowCandidate.get(
      `/api/v1/jobs/${job._id}/match`
    );
    expect(updatedLiveMatch.status).toBe(200);
    expect(updatedLiveMatch.body.data.score).toBe(100);

    // Employer gets applications sorted by matchScore: both applicants present (no auto-hide), 100 first, 25 unchanged
    const appsSortedRes = await ownerA.get(
      `/api/v1/jobs/${job._id}/applications?sort=matchScore`
    );
    expect(appsSortedRes.status).toBe(200);
    expect(appsSortedRes.body.data).toHaveLength(2);
    expect(appsSortedRes.body.data[0].matchScore).toBe(100);
    expect(appsSortedRes.body.data[1].matchScore).toBe(25);
    expect(appsSortedRes.body.data[1].matchDetails.missingSkills).toEqual([
      "node.js",
      "mongodb",
    ]);

    // Invalid sort param returns 400
    const badSortRes = await ownerA.get(
      `/api/v1/jobs/${job._id}/applications?sort=score`
    );
    expect(badSortRes.status).toBe(400);

    // Other company employer cannot access applications + scores
    const otherCompanyRes = await ownerB.get(
      `/api/v1/jobs/${job._id}/applications?sort=matchScore`
    );
    expect(otherCompanyRes.status).toBe(403);
  });
});
